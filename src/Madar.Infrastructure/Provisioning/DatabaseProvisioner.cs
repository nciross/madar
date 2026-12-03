using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace Madar.Infrastructure.Provisioning;

/// <summary>
/// Gives each project a passwordless database role that can use its own schema and nothing else.
/// Runs as the database administrator identity, in a job inside the private network. Safe to run again.
/// </summary>
public static partial class DatabaseProvisioner
{
    private const string RoleExists = "select exists (select 1 from pg_roles where rolname = $1)";
    private const string CreateRole = "select pgaadauth_create_principal_with_oid($1, $2, 'service', false, false)";

    public static async Task RunAsync(IConfiguration configuration, bool allowDatabasePassword)
    {
        var settings = configuration.GetSection("Provisioning");
        var projects = JsonSerializer.Deserialize<List<Project>>(settings["Projects"] ?? "[]", JsonSerializerOptions.Web)!;
        var database = settings["Database"] ?? throw new InvalidOperationException("Provisioning:Database is required.");
        projects.ForEach(Validate);

        await using (var server = Open(settings["ConnectionString"], "postgres", allowDatabasePassword))
        {
            foreach (var project in projects)
            {
                await EnsureRoleAsync(server, project);
            }
        }

        await using var apps = Open(settings["ConnectionString"], database, allowDatabasePassword);
        await ExecuteAsync(apps, $"revoke all on database {Quote(database)} from public");
        await ExecuteAsync(apps, "revoke all on schema public from public");
        foreach (var project in projects)
        {
            var (role, schema) = (Quote(project.Role), Quote(project.Schema));
            await ExecuteAsync(apps, $"create schema if not exists {schema}");
            await ExecuteAsync(apps, $"revoke all on schema {schema} from public");
            await ExecuteAsync(apps, $"grant connect on database {Quote(database)} to {role}");
            await ExecuteAsync(apps, $"grant usage, create on schema {schema} to {role}");
        }
    }

    private static NpgsqlDataSource Open(string? connectionString, string database, bool allowDatabasePassword)
    {
        var connection = new NpgsqlConnectionStringBuilder(connectionString) { Database = database };
        var builder = new NpgsqlDataSourceBuilder(connection.ConnectionString);
        if (string.IsNullOrEmpty(connection.Password))
        {
            DependencyInjection.UseManagedIdentity(builder);
        }
        else if (!allowDatabasePassword)
        {
            throw new InvalidOperationException("The database must use the managed identity, not a password.");
        }

        return builder.Build();
    }

    private static async Task EnsureRoleAsync(NpgsqlDataSource server, Project project)
    {
        await using var exists = server.CreateCommand(RoleExists);
        exists.Parameters.Add(new() { Value = project.Role });
        if (await exists.ExecuteScalarAsync() is true)
        {
            return;
        }

        await using var create = server.CreateCommand(CreateRole);
        create.Parameters.Add(new() { Value = project.Role });
        create.Parameters.Add(new() { Value = project.ObjectId.ToString() });
        await create.ExecuteNonQueryAsync();
    }

    private static async Task ExecuteAsync(NpgsqlDataSource source, string sql)
    {
        await using var command = source.CreateCommand(sql);
        await command.ExecuteNonQueryAsync();
    }

    // Identifiers cannot be parameters, so only plain names get this far.
    private static void Validate(Project project)
    {
        if (!RoleName().IsMatch(project.Role) || !SchemaName().IsMatch(project.Schema))
        {
            throw new InvalidOperationException($"Invalid role or schema name for project '{project.Role}'.");
        }
    }

    private static string Quote(string identifier) => new NpgsqlCommandBuilder().QuoteIdentifier(identifier);

    [GeneratedRegex(@"\Aid-[a-z][a-z0-9-]{0,40}\z")]
    private static partial Regex RoleName();

    [GeneratedRegex(@"\A[a-z][a-z0-9_]{0,62}\z")]
    private static partial Regex SchemaName();

    private sealed record Project(string Role, Guid ObjectId, string Schema);
}
