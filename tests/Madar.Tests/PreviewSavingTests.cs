using System.IO.Compression;
using System.Text;
using Madar.Application.DevOps;
using Madar.Application.Previews;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Madar.Infrastructure.Persistence;
using Madar.Infrastructure.Previews;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Madar.Tests;

/// <summary>Versions waiting for the app's pipeline: saved from its "preview" artifact, or given up.</summary>
public sealed class PreviewSavingTests : IDisposable
{
    private static readonly DateTimeOffset Now = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);

    private readonly AppDbContext _db = new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    private readonly string _root = Directory.CreateTempSubdirectory("madar-saved").FullName;
    private readonly Artifacts _artifacts = new();
    private readonly Project _project = Project.Create("rooms", "Rooms", "Book a room.", ProjectKind.App, "alice", Now);

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_version_is_saved_from_the_pipeline_artifact()
    {
        var version = await Pending(Commit(1), Now);
        _artifacts.Add(Commit(1), ("preview/screens.js", "render()"), ("preview/picture.png", "png"));

        await Save(Now.AddMinutes(5));

        Assert.Equal(PreviewVersionState.Ready, version.State);
        Assert.Equal($"{_project.Id:N}/{Commit(1)}/screens.js", version.ScreensBlob);
        Assert.NotNull(version.PictureBlob);
        Assert.Equal("render()", await Read(Commit(1), "screens.js"));
    }

    [Fact]
    public async Task Without_an_artifact_it_waits_then_gives_up_after_half_an_hour()
    {
        var version = await Pending(Commit(1), Now);

        await Save(Now.AddMinutes(10));
        var waiting = version.State;
        await Save(Now.AddMinutes(31));

        Assert.Equal(PreviewVersionState.Pending, waiting);
        Assert.Equal(PreviewVersionState.Failed, version.State);
    }

    [Fact]
    public async Task An_artifact_without_screens_fails_and_other_files_are_ignored()
    {
        var version = await Pending(Commit(1), Now);
        _artifacts.Add(Commit(1), ("preview/../../escape.js", "x"), ("preview/deep/screens.js", "x"), ("other/screens.js", "x"));

        await Save(Now.AddMinutes(5));

        Assert.Equal(PreviewVersionState.Failed, version.State);
        Assert.Contains("without its screens", version.Error, StringComparison.Ordinal);
        Assert.Empty(Directory.EnumerateFiles(_root, "*", SearchOption.AllDirectories));
    }

    [Fact]
    public async Task Only_the_three_newest_merged_versions_are_kept()
    {
        for (var index = 1; index <= 4; index++)
        {
            await Pending(Commit(index), Now.AddMinutes(index));
            _artifacts.Add(Commit(index), ("preview/screens.js", $"v{index}"));
        }

        await Save(Now.AddMinutes(10));

        Assert.Equal(
            [Commit(2), Commit(3), Commit(4)],
            _db.PreviewVersions.AsNoTracking().Select(version => version.Commit).AsEnumerable().Order());
        Assert.Null(await Read(Commit(1), "screens.js"));
    }

    public void Dispose()
    {
        _db.Dispose();
        Directory.Delete(_root, recursive: true);
    }

    private static string Commit(int index) => new(index.ToString(System.Globalization.CultureInfo.InvariantCulture)[0], 40);

    private async Task<PreviewVersion> Pending(string commit, DateTimeOffset at)
    {
        if (!_db.Projects.Any())
        {
            _db.Projects.Add(_project);
        }

        var version = PreviewVersion.Create(_project.Id, commit, PreviewVersionKind.Merged, at);
        _db.PreviewVersions.Add(version);
        await _db.SaveChangesAsync(Cancellation);
        return version;
    }

    private async Task Save(DateTimeOffset at) =>
        await new SavePendingPreviewsHandler(_db, _artifacts, new LocalPreviewStore(_root), new FixedClock(at))
            .Handle(new SavePendingPreviewsCommand(), Cancellation);

    private async Task<string?> Read(string commit, string name)
    {
        await using var stream = await new LocalPreviewStore(_root).OpenAsync(_project.Id, commit, name, Cancellation);
        return stream is null ? null : await new StreamReader(stream).ReadToEndAsync(Cancellation);
    }

    private sealed class FixedClock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    private sealed class Artifacts : IPipelines
    {
        private readonly Dictionary<string, byte[]> _zips = [];

        public void Add(string commit, params (string Path, string Content)[] files)
        {
            using var buffer = new MemoryStream();
            using (var zip = new ZipArchive(buffer, ZipArchiveMode.Create, leaveOpen: true))
            {
                foreach (var (path, content) in files)
                {
                    using var writer = new StreamWriter(zip.CreateEntry(path).Open(), Encoding.UTF8);
                    writer.Write(content);
                }
            }

            _zips[commit] = buffer.ToArray();
        }

        public Task<Stream?> DownloadArtifactAsync(string slug, string commit, string artifact, CancellationToken cancellationToken) =>
            Task.FromResult<Stream?>(_zips.TryGetValue(commit, out var zip) ? new MemoryStream(zip) : null);

        public Task<IReadOnlyList<PipelineRun>> ListRunsAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<PipelineRun>>([]);

        public Task<LiveVersion?> GetLiveAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult<LiveVersion?>(null);

        public Task<PullRequest?> DeployAsync(string slug, string version, CancellationToken cancellationToken) =>
            Task.FromResult<PullRequest?>(null);
    }
}
