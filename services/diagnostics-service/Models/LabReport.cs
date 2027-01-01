namespace DiagnosticsService.Models;

public class LabReport
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string PatientId { get; set; } = string.Empty;
    public string TestName { get; set; } = string.Empty;
    public string S3Key { get; set; } = string.Empty;
    public string Status { get; set; } = "PENDING"; // PENDING -> READY
    public decimal Fee { get; set; } = 0m;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}