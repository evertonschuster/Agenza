using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261128185336_AddServiceConcurrencyToken : Migration
{
    // Version maps to PostgreSQL's xmin system column, which every row already has: there is nothing to create
    // (the scaffolded AddColumn would fail on the reserved name). The migration only records the model.
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
    }
}
