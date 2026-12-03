using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Madar.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSlug : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Slug",
                schema: "madar",
                table: "projects",
                type: "character varying(19)",
                maxLength: 19,
                nullable: false,
                defaultValue: "");

            // Projects saved before slugs existed get one from their identifier.
            migrationBuilder.Sql(
                """UPDATE madar.projects SET "Slug" = 'p-' || left(replace("Id"::text, '-', ''), 8) || '-' || right("Id"::text, 6) WHERE "Slug" = '';""");

            migrationBuilder.CreateIndex(
                name: "IX_projects_Slug",
                schema: "madar",
                table: "projects",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_projects_Slug",
                schema: "madar",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "Slug",
                schema: "madar",
                table: "projects");
        }
    }
}
