using DiagnosticsService.Models;
using Microsoft.EntityFrameworkCore;

namespace DiagnosticsService.Data;

public class DiagnosticsDbContext(DbContextOptions<DiagnosticsDbContext> options) : DbContext(options)
{
    public DbSet<LabReport> LabReports => Set<LabReport>();
}