using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Madar.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddPreviewSessions : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "preview_sessions",
            schema: "madar",
            columns: table => new
            {
                ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                Commit = table.Column<string>(type: "character(40)", fixedLength: true, maxLength: 40, nullable: false),
                State = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                StartedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                LastUsedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Error = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_preview_sessions", x => x.ProjectId);
                table.ForeignKey(
                    name: "FK_preview_sessions_projects_ProjectId",
                    column: x => x.ProjectId,
                    principalSchema: "madar",
                    principalTable: "projects",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_preview_sessions_State_LastUsedAt",
            schema: "madar",
            table: "preview_sessions",
            columns: new[] { "State", "LastUsedAt" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "preview_sessions",
            schema: "madar");
    }
}
