using Madar.Application.Common;
using Madar.Application.DevOps;
using Madar.Application.Projects;
using Madar.Domain.Building;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Building;

public sealed record BuilderDto(
    Guid Id,
    string Name,
    string Slug,
    bool IsMine,
    bool HasRepository,
    string Connection,
    bool IsLocal,
    string? RepositoryUrl,
    string? BoardUrl);

// Every view answers null when the signed-in user may not see the project.

public sealed record GetBuilderQuery(Guid ProjectId) : IQuery<BuilderDto?>;

public sealed record ListFilesQuery(Guid ProjectId) : IQuery<IReadOnlyList<string>?>;

public sealed record ReadFileQuery(Guid ProjectId, string Path) : IQuery<SourceFile?>;

/// <param name="Commit">Null for main; otherwise the commit of the task the AI is writing now. Any other commit is
/// refused, so the preview can never be used to read an arbitrary version of the repository.</param>
public sealed record GetPreviewQuery(Guid ProjectId, string? Commit = null) : IQuery<IReadOnlyList<SourceFile>?>;

public sealed record ListCommitsQuery(Guid ProjectId) : IQuery<IReadOnlyList<Commit>?>;

public sealed record ListWorkItemsQuery(Guid ProjectId) : IQuery<IReadOnlyList<WorkItem>?>;

public sealed record LiveDto(LiveVersion? Live);

public sealed record GetLiveQuery(Guid ProjectId) : IQuery<LiveDto?>;

public sealed record ListPipelineRunsQuery(Guid ProjectId) : IQuery<IReadOnlyList<PipelineRun>?>;

/// <summary>Finds the repository of a project the signed-in user may see.</summary>
public sealed class ProjectLookup(IAppDbContext db, ICurrentUser user, IRepositories repositories)
{
    public async Task<string?> VisibleAsync(Guid projectId, CancellationToken cancellationToken) =>
        await db.ProjectsVisibleTo(user.Id)
            .AsNoTracking()
            .Where(project => project.Id == projectId)
            .Select(project => project.Slug)
            .SingleOrDefaultAsync(cancellationToken);

    /// <summary>Null when not visible, empty when there is no repository yet.</summary>
    public async Task<IReadOnlyList<T>?> ReadAsync<T>(
        Guid projectId,
        Func<string, Task<IReadOnlyList<T>>> read,
        CancellationToken cancellationToken)
    {
        var slug = await VisibleAsync(projectId, cancellationToken);
        if (slug is null)
        {
            return null;
        }

        return await repositories.ExistsAsync(slug, cancellationToken) ? await read(slug) : [];
    }
}

public sealed class GetBuilderHandler(
    IAppDbContext db,
    ICurrentUser user,
    IConnections connections,
    IRepositories repositories) : IQueryHandler<GetBuilderQuery, BuilderDto?>
{
    public async ValueTask<BuilderDto?> Handle(GetBuilderQuery query, CancellationToken cancellationToken)
    {
        var userId = user.Id;
        var project = await db.ProjectsVisibleTo(userId)
            .AsNoTracking()
            .Where(saved => saved.Id == query.ProjectId)
            .Select(saved => new { saved.Id, saved.Name, saved.Slug, IsMine = saved.OwnerId == userId })
            .SingleOrDefaultAsync(cancellationToken);
        if (project is null)
        {
            return null;
        }

        var connection = await connections.GetAsync(cancellationToken);
        var exists = await repositories.ExistsAsync(project.Slug, cancellationToken);
        return new BuilderDto(
            project.Id,
            project.Name,
            project.Slug,
            project.IsMine,
            exists,
            connection.Name,
            connection.IsLocal,
            connection.Url is null ? null : $"{connection.Url}/_git/{project.Slug}",
            connection.Url is null ? null : $"{connection.Url}/_boards");
    }
}

public sealed class ListFilesHandler(ProjectLookup lookup, IRepositories repositories)
    : IQueryHandler<ListFilesQuery, IReadOnlyList<string>?>
{
    public async ValueTask<IReadOnlyList<string>?> Handle(ListFilesQuery query, CancellationToken cancellationToken) =>
        await lookup.ReadAsync(
            query.ProjectId, slug => repositories.ListPathsAsync(slug, cancellationToken), cancellationToken);
}

public sealed class ReadFileHandler(ProjectLookup lookup, IRepositories repositories)
    : IQueryHandler<ReadFileQuery, SourceFile?>
{
    public async ValueTask<SourceFile?> Handle(ReadFileQuery query, CancellationToken cancellationToken)
    {
        var slug = await lookup.VisibleAsync(query.ProjectId, cancellationToken);
        if (slug is null || !await repositories.ExistsAsync(slug, cancellationToken))
        {
            return null;
        }

        // Only a path the repository really lists is read.
        var paths = await repositories.ListPathsAsync(slug, cancellationToken);
        return paths.Contains(query.Path) && await repositories.ReadAsync(slug, query.Path, cancellationToken) is { } content
            ? new SourceFile(query.Path, content)
            : null;
    }
}

public sealed class GetPreviewHandler(IAppDbContext db, ProjectLookup lookup, IRepositories repositories)
    : IQueryHandler<GetPreviewQuery, IReadOnlyList<SourceFile>?>
{
    private const string Folder = "src/web/src/";

    public async ValueTask<IReadOnlyList<SourceFile>?> Handle(
        GetPreviewQuery query,
        CancellationToken cancellationToken)
    {
        if (query.Commit is null)
        {
            return await lookup.ReadAsync(
                query.ProjectId, slug => repositories.ReadFolderAsync(slug, Folder, cancellationToken), cancellationToken);
        }

        if (!BuildRun.IsCommit(query.Commit))
        {
            return null;
        }

        var writing = await db.BuildRuns
            .AsNoTracking()
            .AnyAsync(
                run => run.ProjectId == query.ProjectId
                    && (run.Status == BuildStatus.Queued || run.Status == BuildStatus.Running)
                    && run.PreviewCommit == query.Commit,
                cancellationToken);
        return writing
            ? await lookup.ReadAsync(
                query.ProjectId,
                slug => repositories.ReadFolderAtAsync(slug, Folder, query.Commit, cancellationToken),
                cancellationToken)
            : null;
    }
}

public sealed class ListCommitsHandler(ProjectLookup lookup, IRepositories repositories)
    : IQueryHandler<ListCommitsQuery, IReadOnlyList<Commit>?>
{
    public async ValueTask<IReadOnlyList<Commit>?> Handle(ListCommitsQuery query, CancellationToken cancellationToken) =>
        await lookup.ReadAsync(
            query.ProjectId, slug => repositories.ListCommitsAsync(slug, cancellationToken), cancellationToken);
}

public sealed class ListWorkItemsHandler(ProjectLookup lookup, IBoards boards)
    : IQueryHandler<ListWorkItemsQuery, IReadOnlyList<WorkItem>?>
{
    public async ValueTask<IReadOnlyList<WorkItem>?> Handle(
        ListWorkItemsQuery query,
        CancellationToken cancellationToken) =>
        await lookup.ReadAsync(
            query.ProjectId, slug => boards.ListAsync(slug, cancellationToken), cancellationToken);
}

public sealed class GetLiveHandler(ProjectLookup lookup, IRepositories repositories, IPipelines pipelines)
    : IQueryHandler<GetLiveQuery, LiveDto?>
{
    public async ValueTask<LiveDto?> Handle(GetLiveQuery query, CancellationToken cancellationToken)
    {
        var slug = await lookup.VisibleAsync(query.ProjectId, cancellationToken);
        if (slug is null)
        {
            return null;
        }

        return new LiveDto(await repositories.ExistsAsync(slug, cancellationToken)
            ? await pipelines.GetLiveAsync(slug, cancellationToken)
            : null);
    }
}

public sealed class ListPipelineRunsHandler(ProjectLookup lookup, IPipelines pipelines)
    : IQueryHandler<ListPipelineRunsQuery, IReadOnlyList<PipelineRun>?>
{
    public async ValueTask<IReadOnlyList<PipelineRun>?> Handle(
        ListPipelineRunsQuery query,
        CancellationToken cancellationToken) =>
        await lookup.ReadAsync(
            query.ProjectId, slug => pipelines.ListRunsAsync(slug, cancellationToken), cancellationToken);
}
