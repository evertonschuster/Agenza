using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261205115741_AddAppointments : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Appointments",
            schema: "services",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Code = table.Column<int>(type: "integer", nullable: false),
                ClientId = table.Column<Guid>(type: "uuid", nullable: false),
                ServiceId = table.Column<Guid>(type: "uuid", nullable: false),
                StartsAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                EndsAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Modality = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                Notes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                Pricing_MaxDiscountPercentage = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                Pricing_Price = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                ScheduleBuffer_AfterMinutes = table.Column<int>(type: "integer", nullable: false),
                ScheduleBuffer_BeforeMinutes = table.Column<int>(type: "integer", nullable: false),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                CreatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                DeletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                DeletedBy = table.Column<Guid>(type: "uuid", nullable: true),
                TenantId = table.Column<Guid>(type: "uuid", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Appointments", x => x.Id);
                table.UniqueConstraint("AK_Appointments_TenantId_Id", x => new { x.TenantId, x.Id });
                table.CheckConstraint("CK_Appointments_Modality", "\"Modality\" IN ('InPerson', 'Online')");
                table.CheckConstraint("CK_Appointments_Period", "\"StartsAt\" < \"EndsAt\"");
                table.CheckConstraint("CK_Appointments_Pricing", "\"Pricing_Price\" BETWEEN 0 AND 99999999.99 AND \"Pricing_MaxDiscountPercentage\" BETWEEN 0 AND 100");
                table.CheckConstraint("CK_Appointments_ScheduleBuffer", "\"ScheduleBuffer_BeforeMinutes\" BETWEEN 0 AND 120 AND \"ScheduleBuffer_AfterMinutes\" BETWEEN 0 AND 120");
                table.CheckConstraint("CK_Appointments_Status", "\"Status\" IN ('Scheduled')");
                table.ForeignKey(
                    name: "FK_Appointments_Clients_TenantId_ClientId",
                    columns: x => new { x.TenantId, x.ClientId },
                    principalSchema: "services",
                    principalTable: "Clients",
                    principalColumns: new[] { "TenantId", "Id" },
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Appointments_Services_TenantId_ServiceId",
                    columns: x => new { x.TenantId, x.ServiceId },
                    principalSchema: "services",
                    principalTable: "Services",
                    principalColumns: new[] { "TenantId", "Id" },
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Appointments_DeletedAt",
            schema: "services",
            table: "Appointments",
            column: "DeletedAt");

        migrationBuilder.CreateIndex(
            name: "IX_Appointments_TenantId",
            schema: "services",
            table: "Appointments",
            column: "TenantId");

        migrationBuilder.CreateIndex(
            name: "IX_Appointments_TenantId_ClientId_StartsAt",
            schema: "services",
            table: "Appointments",
            columns: new[] { "TenantId", "ClientId", "StartsAt" });

        migrationBuilder.CreateIndex(
            name: "IX_Appointments_TenantId_Code",
            schema: "services",
            table: "Appointments",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "\"DeletedAt\" IS NULL");

        migrationBuilder.CreateIndex(
            name: "IX_Appointments_TenantId_ServiceId",
            schema: "services",
            table: "Appointments",
            columns: new[] { "TenantId", "ServiceId" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Appointments",
            schema: "services");
    }
}
