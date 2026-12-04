using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Madar.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class AddPreviewTickets : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "preview_tickets",
            schema: "madar",
            columns: table => new
            {
                Hash = table.Column<byte[]>(type: "bytea", maxLength: 32, nullable: false),
                ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                ExpiresAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_preview_tickets", x => x.Hash);
                table.ForeignKey(
                    name: "FK_preview_tickets_projects_ProjectId",
                    column: x => x.ProjectId,
                    principalSchema: "madar",
                    principalTable: "projects",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_preview_tickets_ExpiresAt",
            schema: "madar",
            table: "preview_tickets",
            column: "ExpiresAt");

        migrationBuilder.CreateIndex(
            name: "IX_preview_tickets_ProjectId",
            schema: "madar",
            table: "preview_tickets",
            column: "ProjectId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "preview_tickets",
            schema: "madar");
    }
}
