import { useEffect, useState } from "react";
import { io } from "socket.io-client";

interface Appointment {
  id: string;
  doctorName: string;
  clinicName: string;
  appointmentTime: string;
  status: string;
}

interface LabReport {
  id: string;
  testName: string;
  fee: number;
  status: string;
  s3Key: string;
}

interface NotificationItem {
  _id: string;
  eventType: string;
  message: string;
  createdAt: string;
}

const PATIENT_ID = "patient-1";
const CLINICAL_API = "http://localhost:8081/api/appointments";
const DIAGNOSTICS_API = "http://localhost:5082/api/lab-reports";
const REALTIME_API = "http://localhost:3001";

export default function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<LabReport[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [doctorName, setDoctorName] = useState("Dr. Silva");
  const [clinicName, setClinicName] = useState("Colombo Care");
  const [appointmentTime, setAppointmentTime] = useState("2027-01-15T10:30");

  const loadData = async () => {
    try {
      const [apptRes, repRes, notifRes] = await Promise.all([
        fetch(`${CLINICAL_API}/patient/${PATIENT_ID}`),
        fetch(`${DIAGNOSTICS_API}/patient/${PATIENT_ID}`),
        fetch(`${REALTIME_API}/api/notifications/${PATIENT_ID}`),
      ]);
      if (apptRes.ok) setAppointments(await apptRes.json());
      if (repRes.ok) setReports(await repRes.json());
      if (notifRes.ok) setNotifications(await notifRes.json());
    } catch (err) {
      console.error("Failed to fetch data from services:", err);
    }
  };

  useEffect(() => {
    loadData();

    const socket = io(REALTIME_API);
    socket.emit("join", PATIENT_ID);
    socket.on("notification", (item: NotificationItem) => {
      setNotifications((prev) => [item, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(CLINICAL_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: PATIENT_ID,
        doctorName,
        clinicName,
        appointmentTime: `${appointmentTime}:00`,
      }),
    });
    if (res.ok) {
      const saved = await res.json();
      setAppointments((prev) => [saved, ...prev]);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>CareMesh — Patient Portal</h1>
      <p style={{ color: "#555" }}>Logged in as: <strong>{PATIENT_ID}</strong></p>

      <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16, marginBottom: 20 }}>
        <h2>Book an Appointment</h2>
        <form onSubmit={handleBook} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder="Doctor name" required />
          <input value={clinicName} onChange={(e) => setClinicName(e.target.value)} placeholder="Clinic name" required />
          <input type="datetime-local" value={appointmentTime} onChange={(e) => setAppointmentTime(e.target.value)} required />
          <button type="submit">Book</button>
        </form>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <h3>Appointments ({appointments.length})</h3>
          {appointments.map((a) => (
            <div key={a.id} style={{ padding: "8px 0", borderBottom: "1px solid #eee" }}>
              <strong>{a.doctorName}</strong>
              <div>{a.clinicName}</div>
              <small>{a.status}</small>
            </div>
          ))}
        </section>

        <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <h3>Lab Reports ({reports.length})</h3>
          {reports.map((r) => (
            <div key={r.id} style={{ padding: "8px 0", borderBottom: "1px solid #eee" }}>
              <strong>{r.testName}</strong>
              <div>Fee: LKR {r.fee}</div>
              <small>Status: {r.status}</small>
            </div>
          ))}
        </section>

        <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16 }}>
          <h3>Live Notifications ({notifications.length})</h3>
          {notifications.map((n) => (
            <div key={n._id} style={{ padding: "8px 0", borderBottom: "1px solid #eee" }}>
              <strong>{n.eventType}</strong>
              <div>{n.message}</div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}