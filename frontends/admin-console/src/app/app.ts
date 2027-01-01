import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Appointment {
  id: string;
  patientId: string;
  doctorName: string;
  clinicName: string;
  appointmentTime: string;
  status: string;
}

interface LabReport {
  id: string;
  patientId: string;
  testName: string;
  fee: number;
  status: string;
  s3Key: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="max-width: 1000px; margin: 0 auto; padding: 24px; font-family: system-ui, sans-serif;">
      <h1>CareMesh — Admin &amp; Lab Console</h1>
      <p style="color: #555;">Manage appointments (Spring Boot) and lab reports (.NET 8 + RabbitMQ + S3)</p>

      <section style="border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <h2>Create Lab Report</h2>
        <form (ngSubmit)="createReport()" style="display: flex; gap: 8px; flex-wrap: wrap;">
          <input [(ngModel)]="newReport.patientId" name="patientId" placeholder="Patient ID" required />
          <input [(ngModel)]="newReport.testName" name="testName" placeholder="Test name" required />
          <input [(ngModel)]="newReport.fee" name="fee" type="number" placeholder="Fee (LKR)" required />
          <button type="submit">Create Report</button>
        </form>
        <p *ngIf="lastMessage" style="color: #0a7a2f; margin-top: 8px;">{{ lastMessage }}</p>
      </section>

      <section style="border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <h2>Lab Reports ({{ reports.length }})</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="text-align: left; border-bottom: 2px solid #ccc;">
              <th style="padding: 8px;">Patient</th>
              <th style="padding: 8px;">Test</th>
              <th style="padding: 8px;">Fee (LKR)</th>
              <th style="padding: 8px;">Status</th>
              <th style="padding: 8px;">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of reports" style="border-bottom: 1px solid #eee;">
              <td style="padding: 8px;">{{ r.patientId }}</td>
              <td style="padding: 8px;">{{ r.testName }}</td>
              <td style="padding: 8px;">{{ r.fee }}</td>
              <td style="padding: 8px;"><strong>{{ r.status }}</strong></td>
              <td style="padding: 8px;">
                <button *ngIf="r.status === 'PENDING'" (click)="markReady(r.id)">Mark Ready</button>
                <span *ngIf="r.status === 'READY'" style="color: #0a7a2f;">Sent to patient</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section style="border: 1px solid #ddd; border-radius: 8px; padding: 16px;">
        <h2>All Appointments ({{ appointments.length }})</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="text-align: left; border-bottom: 2px solid #ccc;">
              <th style="padding: 8px;">Patient</th>
              <th style="padding: 8px;">Doctor</th>
              <th style="padding: 8px;">Clinic</th>
              <th style="padding: 8px;">Time</th>
              <th style="padding: 8px;">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let a of appointments" style="border-bottom: 1px solid #eee;">
              <td style="padding: 8px;">{{ a.patientId }}</td>
              <td style="padding: 8px;">{{ a.doctorName }}</td>
              <td style="padding: 8px;">{{ a.clinicName }}</td>
              <td style="padding: 8px;">{{ a.appointmentTime }}</td>
              <td style="padding: 8px;">{{ a.status }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  `
})
export class App implements OnInit {
  private http = inject(HttpClient);

  private readonly clinicalApi = 'http://localhost:8081/api/appointments';
  private readonly diagnosticsApi = 'http://localhost:5082/api/lab-reports';

  appointments: Appointment[] = [];
  reports: LabReport[] = [];

  newReport = { patientId: 'patient-1', testName: 'Lipid Profile', fee: 3200 };
  lastMessage = '';

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.http.get<Appointment[]>(this.clinicalApi).subscribe({
      next: (data) => (this.appointments = data),
      error: (err) => console.error('Failed to load appointments:', err)
    });

    this.http.get<LabReport[]>(this.diagnosticsApi).subscribe({
      next: (data) => (this.reports = data),
      error: (err) => console.error('Failed to load lab reports:', err)
    });
  }

  createReport() {
    this.http.post<{ report: LabReport; uploadUrl: string }>(this.diagnosticsApi, this.newReport).subscribe({
      next: (res) => {
        this.reports = [res.report, ...this.reports];
        this.lastMessage = `Created "${res.report.testName}" (S3 upload URL generated).`;
      },
      error: (err) => console.error('Failed to create report:', err)
    });
  }

  markReady(id: string) {
    this.http.post<{ report: LabReport; downloadUrl: string }>(`${this.diagnosticsApi}/${id}/complete`, {}).subscribe({
      next: (res) => {
        this.reports = this.reports.map((r) => (r.id === id ? res.report : r));
        this.lastMessage = `Marked "${res.report.testName}" READY — notification sent via RabbitMQ!`;
      },
      error: (err) => console.error('Failed to mark report ready:', err)
    });
  }
}