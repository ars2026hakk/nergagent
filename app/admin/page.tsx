"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface ResultRecord {
  studentName: string;
  subject?: string | null;
  task?: string | null;
  testId: string;
  score: number;
  percentage: number;
  correctAnswers: number;
  wrongAnswers: number;
  timeSpent: number;
  date: string;
  topicsMistaken: string[];
  aiFeedback: string;
}

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}m ${rest}s`;
};

export default function AdminPage() {
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/results");
        const data = await res.json();
        setResults(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Failed to fetch results", error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalTests = results.length;
  const averagePercentage = totalTests
    ? Math.round(results.reduce((sum, item) => sum + (item.percentage || 0), 0) / totalTests)
    : 0;
  const averageTimeSeconds = totalTests
    ? Math.round(results.reduce((sum, item) => sum + (item.timeSpent || 0), 0) / totalTests)
    : 0;

  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    results.forEach((item) => {
      item.topicsMistaken?.forEach((topic) => {
        counts[topic] = (counts[topic] || 0) + 1;
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [results]);

  const students = useMemo(() => {
    return Array.from(new Set(results.map((item) => item.studentName))).sort();
  }, [results]);

  const selectedResults = selectedStudent
    ? results.filter((item) => item.studentName === selectedStudent)
    : [];

  const progressByDate = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    results.forEach((item) => {
      const dateKey = new Date(item.date).toLocaleDateString("et-EE");
      if (!map[dateKey]) {
        map[dateKey] = { total: 0, count: 0 };
      }
      map[dateKey].total += item.percentage;
      map[dateKey].count += 1;
    });
    return Object.entries(map)
      .map(([date, value]) => ({ date, average: Math.round(value.total / value.count), count: value.count }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [results]);

  return (
    <main style={{ padding: 20, minHeight: "100vh", backgroundColor: "#F0F8F0", color: "#000" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 25 }}>
          <div>
            <h1 style={{ fontSize: 36, margin: 0 }}>Admin dashboard</h1>
            <p style={{ color: "#333", marginTop: 10, maxWidth: 720 }}>Siin näed kokkuvõtet testiandmetest, arengukohti ja õpilaste edenemist ajas.</p>
          </div>
          <Link href="/" style={{ textDecoration: "none" }}>
            <button style={{ background: "#1976D2", color: "white", border: "none", borderRadius: 12, padding: "14px 22px", cursor: "pointer", fontSize: 16 }}>Tagasi kodulehele</button>
          </Link>
        </div>

        <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", marginBottom: 24 }}>
          <div style={{ backgroundColor: "white", padding: 22, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <p style={{ margin: 0, color: "#555", fontSize: 14 }}>Keskmine protsent</p>
            <p style={{ margin: "14px 0 0", fontSize: 32, fontWeight: 700 }}>{averagePercentage}%</p>
          </div>
          <div style={{ backgroundColor: "white", padding: 22, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <p style={{ margin: 0, color: "#555", fontSize: 14 }}>Keskmine aeg</p>
            <p style={{ margin: "14px 0 0", fontSize: 32, fontWeight: 700 }}>{formatTime(averageTimeSeconds)}</p>
          </div>
          <div style={{ backgroundColor: "white", padding: 22, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <p style={{ margin: 0, color: "#555", fontSize: 14 }}>Testid kokku</p>
            <p style={{ margin: "14px 0 0", fontSize: 32, fontWeight: 700 }}>{totalTests}</p>
          </div>
          <div style={{ backgroundColor: "white", padding: 22, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <p style={{ margin: 0, color: "#555", fontSize: 14 }}>Kõige segasemad teemad</p>
            <ul style={{ margin: "14px 0 0", paddingLeft: 20, color: "#222", fontSize: 15, lineHeight: 1.6 }}>
              {topicCounts.length > 0 ? topicCounts.slice(0, 5).map(([topic, count]) => (
                <li key={topic}>{topic} ({count})</li>
              )) : <li>Veel andmeid pole</li>}
            </ul>
          </div>
        </div>

        <div style={{ display: "grid", gap: 24, gridTemplateColumns: "1.4fr 0.6fr", marginBottom: 24 }}>
          <div style={{ backgroundColor: "white", padding: 24, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <h2 style={{ marginTop: 0 }}>Õpilaste tulemused</h2>
            {loading ? (
              <p>Laen tulemusi...</p>
            ) : results.length === 0 ? (
              <p>Andmeid pole veel salvestatud.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: 14, borderBottom: "2px solid #E0E0E0" }}>Õpilane</th>
                      <th style={{ textAlign: "left", padding: 14, borderBottom: "2px solid #E0E0E0" }}>Test</th>
                      <th style={{ textAlign: "left", padding: 14, borderBottom: "2px solid #E0E0E0" }}>Protsent</th>
                      <th style={{ textAlign: "left", padding: 14, borderBottom: "2px solid #E0E0E0" }}>Aeg</th>
                      <th style={{ textAlign: "left", padding: 14, borderBottom: "2px solid #E0E0E0" }}>Kuupäev</th>
                      <th style={{ textAlign: "left", padding: 14, borderBottom: "2px solid #E0E0E0" }}>Vaade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.slice().reverse().map((row, index) => (
                      <tr key={index} style={{ backgroundColor: index % 2 === 0 ? "#FAFAFA" : "white" }}>
                        <td style={{ padding: 14, borderBottom: "1px solid #E0E0E0" }}>{row.studentName}</td>
                        <td style={{ padding: 14, borderBottom: "1px solid #E0E0E0" }}>{row.testId}</td>
                        <td style={{ padding: 14, borderBottom: "1px solid #E0E0E0" }}>{row.percentage}%</td>
                        <td style={{ padding: 14, borderBottom: "1px solid #E0E0E0" }}>{formatTime(row.timeSpent)}</td>
                        <td style={{ padding: 14, borderBottom: "1px solid #E0E0E0" }}>{new Date(row.date).toLocaleDateString("et-EE")}</td>
                        <td style={{ padding: 14, borderBottom: "1px solid #E0E0E0" }}>
                          <button
                            onClick={() => setSelectedStudent(row.studentName)}
                            style={{ background: "#1976D2", color: "white", border: "none", borderRadius: 10, padding: "8px 14px", cursor: "pointer" }}
                          >
                            Vaata
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div style={{ backgroundColor: "white", padding: 24, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <h2 style={{ marginTop: 0 }}>Õpilase detailid</h2>
            <div style={{ marginBottom: 18 }}>
              <select
                value={selectedStudent || ""}
                onChange={(e) => setSelectedStudent(e.target.value || null)}
                style={{ width: "100%", padding: 14, borderRadius: 10, border: "2px solid #40E0D0", fontSize: 16, backgroundColor: "#FAFFFD" }}
              >
                <option value="">Vali õpilane</option>
                {students.map((student) => (
                  <option key={student} value={student}>{student}</option>
                ))}
              </select>
            </div>
            {selectedStudent ? (
              <div>
                <p style={{ margin: "0 0 10px 0", fontWeight: 700 }}>{selectedStudent}</p>
                <p style={{ margin: 0, color: "#555" }}>Testid kokku: {selectedResults.length}</p>
                <p style={{ margin: 0, color: "#555" }}>Keskmine tulemus: {Math.round(selectedResults.reduce((sum, item) => sum + item.percentage, 0) / Math.max(1, selectedResults.length))}%</p>
                <div style={{ marginTop: 18, backgroundColor: "#F0F8F0", padding: 16, borderRadius: 12, border: "1px solid #D1E9E0" }}>
                  <h3 style={{ marginTop: 0 }}>Viimane test</h3>
                  {selectedResults.length > 0 ? (
                    <>
                      <p style={{ margin: "0 0 8px 0" }}>Teema: {selectedResults[selectedResults.length - 1].testId}</p>
                      <p style={{ margin: "0 0 8px 0" }}>Protsent: {selectedResults[selectedResults.length - 1].percentage}%</p>
                      <p style={{ margin: 0 }}>Aeg: {formatTime(selectedResults[selectedResults.length - 1].timeSpent)}</p>
                    </>
                  ) : (
                    <p style={{ margin: 0 }}>Pole tulemusi.</p>
                  )}
                </div>
              </div>
            ) : (
              <p>Vali õpilane, et näha detailset edasiminekut.</p>
            )}
          </div>
        </div>

        <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
          <div style={{ backgroundColor: "white", padding: 24, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <h2 style={{ marginTop: 0 }}>Protsendi trend</h2>
            {progressByDate.length > 0 ? (
              <ul style={{ paddingLeft: 20, margin: 0 }}>
                {progressByDate.map((item) => (
                  <li key={item.date} style={{ marginBottom: 10 }}>
                    <strong>{item.date}</strong>: {item.average}% ({item.count} testi)
                  </li>
                ))}
              </ul>
            ) : (
              <p>Puudub ajatrend.</p>
            )}
          </div>
          <div style={{ backgroundColor: "white", padding: 24, borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
            <h2 style={{ marginTop: 0 }}>Märkus</h2>
            <p style={{ color: "#333", lineHeight: 1.7 }}>See dashboard kasutab lihtsat failipõhist andmetalletust. Uued tulemused salvestatakse otse sisse ja neid saab analüüsida admini vaates.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
