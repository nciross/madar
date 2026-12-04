using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Madar.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddPreviewCommit : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "PreviewBranch",
            schema: "madar",
            table: "build_runs",
            type: "character varying(200)",
            maxLength: 200,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "PreviewCommit",
            schema: "madar",
            table: "build_runs",
            type: "character(40)",
            fixedLength: true,
            maxLength: 40,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "PreviewBranch",
            schema: "madar",
            table: "build_runs");

        migrationBuilder.DropColumn(
            name: "PreviewCommit",
            schema: "madar",
            table: "build_runs");
    }
}
