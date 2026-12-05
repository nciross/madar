using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Madar.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddPreviewVersions : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "preview_versions",
            schema: "madar",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                Commit = table.Column<string>(type: "character(40)", fixedLength: true, maxLength: 40, nullable: false),
                Kind = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                State = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                ScreensBlob = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                PictureBlob = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                ServerBlob = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                Error = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_preview_versions", x => x.Id);
                table.ForeignKey(
                    name: "FK_preview_versions_projects_ProjectId",
                    column: x => x.ProjectId,
                    principalSchema: "madar",
                    principalTable: "projects",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_preview_versions_ProjectId_Commit",
            schema: "madar",
            table: "preview_versions",
            columns: new[] { "ProjectId", "Commit" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_preview_versions_ProjectId_Kind_State_CreatedAt",
            schema: "madar",
            table: "preview_versions",
            columns: new[] { "ProjectId", "Kind", "State", "CreatedAt" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "preview_versions",
            schema: "madar");
    }
}
