using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ServicesService.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261204115004_AddAppointments : Migration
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
                ClientId = table.Column<Guid>(type: "uuid", nullable: false),
                ServiceId = table.Column<Guid>(type: "uuid", nullable: false),
                StartsAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Modality = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                Status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                Notes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                BlockedFrom = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                BlockedUntil = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                Buffer_AfterMinutes = table.Column<int>(type: "integer", nullable: false),
                Buffer_BeforeMinutes = table.Column<int>(type: "integer", nullable: false),
                Duration_DefaultMinutes = table.Column<int>(type: "integer", nullable: false),
                Duration_MaxMinutes = table.Column<int>(type: "integer", nullable: false),
                Duration_MinMinutes = table.Column<int>(type: "integer", nullable: false),
                Pricing_MaxDiscountPercentage = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                Pricing_Price = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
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
                table.CheckConstraint("CK_Appointments_BlockedWindow", "\"BlockedFrom\" <= \"StartsAt\" AND \"StartsAt\" < \"BlockedUntil\"");
                table.CheckConstraint("CK_Appointments_Buffer", "\"Buffer_BeforeMinutes\" >= 0 AND \"Buffer_AfterMinutes\" >= 0");
                table.CheckConstraint("CK_Appointments_Duration", "\"Duration_MinMinutes\" >= 1 AND \"Duration_MinMinutes\" <= \"Duration_DefaultMinutes\" AND \"Duration_DefaultMinutes\" <= \"Duration_MaxMinutes\"");
                table.CheckConstraint("CK_Appointments_Modality", "\"Modality\" IN ('InPerson', 'Online')");
                table.CheckConstraint("CK_Appointments_Pricing", "\"Pricing_Price\" BETWEEN 0 AND 99999999.99 AND \"Pricing_MaxDiscountPercentage\" BETWEEN 0 AND 100");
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
            name: "IX_Appointments_TenantId_BlockedFrom_BlockedUntil",
            schema: "services",
            table: "Appointments",
            columns: new[] { "TenantId", "BlockedFrom", "BlockedUntil" });

        migrationBuilder.CreateIndex(
            name: "IX_Appointments_TenantId_ClientId_StartsAt",
            schema: "services",
            table: "Appointments",
            columns: new[] { "TenantId", "ClientId", "StartsAt" });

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
