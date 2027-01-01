using Amazon.S3;
using DiagnosticsService.Data;
using DiagnosticsService.Models;
using DiagnosticsService.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiagnosticsService.Controllers;

[ApiController]
[Route("api/lab-reports")]
public class LabReportsController(
    DiagnosticsDbContext db,
    RabbitPublisher rabbit,
    S3StorageService s3) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<LabReport>>> GetAll()
        => await db.LabReports.OrderByDescending(r => r.CreatedAt).ToListAsync();

    [HttpGet("patient/{patientId}")]
    public async Task<ActionResult<List<LabReport>>> GetByPatient(string patientId)
        => await db.LabReports
            .Where(r => r.PatientId == patientId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

    [HttpPost]
    public async Task<ActionResult<object>> Create([FromBody] LabReport report)
    {
        report.Id = Guid.NewGuid();
        report.S3Key = $"reports/{report.PatientId}/{report.Id}.pdf";
        report.Status = "PENDING";
        report.CreatedAt = DateTime.UtcNow;

        db.LabReports.Add(report);
        await db.SaveChangesAsync();

        var uploadUrl = s3.GeneratePresignedUrl(report.S3Key, HttpVerb.PUT, 15);
        return CreatedAtAction(nameof(GetByPatient), new { patientId = report.PatientId }, new { report, uploadUrl });
    }

    [HttpPost("{id:guid}/complete")]
    public async Task<ActionResult<object>> MarkReady(Guid id)
    {
        var report = await db.LabReports.FindAsync(id);
        if (report is null) return NotFound();

        report.Status = "READY";
        await db.SaveChangesAsync();

        await rabbit.PublishNotificationAsync(
            report.PatientId,
            "REPORT_READY",
            $"Your lab report '{report.TestName}' is ready to download."
        );

        var downloadUrl = s3.GeneratePresignedUrl(report.S3Key, HttpVerb.GET, 15);
        return Ok(new { report, downloadUrl });
    }
}