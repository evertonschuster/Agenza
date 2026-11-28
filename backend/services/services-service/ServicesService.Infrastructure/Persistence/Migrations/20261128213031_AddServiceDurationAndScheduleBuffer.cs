using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261128213031_AddServiceDurationAndScheduleBuffer : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.RenameColumn(
            name: "MinDurationMinutes",
            schema: "services",
            table: "Services",
            newName: "Duration_MinMinutes");

        migrationBuilder.RenameColumn(
            name: "DurationMinutes",
            schema: "services",
            table: "Services",
            newName: "Duration_DefaultMinutes");

        migrationBuilder.RenameColumn(
            name: "MaxDurationMinutes",
            schema: "services",
            table: "Services",
            newName: "Duration_MaxMinutes");

        migrationBuilder.AddColumn<int>(
            name: "ScheduleBuffer_BeforeMinutes",
            schema: "services",
            table: "Services",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<int>(
            name: "ScheduleBuffer_AfterMinutes",
            schema: "services",
            table: "Services",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddCheckConstraint(
            name: "CK_Services_ScheduleBuffer",
            schema: "services",
            table: "Services",
            sql: "\"ScheduleBuffer_BeforeMinutes\" BETWEEN 0 AND 120 AND \"ScheduleBuffer_AfterMinutes\" BETWEEN 0 AND 120 AND \"Duration_MaxMinutes\" + \"ScheduleBuffer_BeforeMinutes\" + \"ScheduleBuffer_AfterMinutes\" <= 1440");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "CK_Services_ScheduleBuffer",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "ScheduleBuffer_BeforeMinutes",
            schema: "services",
            table: "Services");

        migrationBuilder.DropColumn(
            name: "ScheduleBuffer_AfterMinutes",
            schema: "services",
            table: "Services");

        migrationBuilder.RenameColumn(
            name: "Duration_MinMinutes",
            schema: "services",
            table: "Services",
            newName: "MinDurationMinutes");

        migrationBuilder.RenameColumn(
            name: "Duration_DefaultMinutes",
            schema: "services",
            table: "Services",
            newName: "DurationMinutes");

        migrationBuilder.RenameColumn(
            name: "Duration_MaxMinutes",
            schema: "services",
            table: "Services",
            newName: "MaxDurationMinutes");
    }
}
