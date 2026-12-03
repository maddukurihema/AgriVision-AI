import { jsPDF } from 'jspdf';
import type { DetectionRecord } from '../services/api';
import type { UserProfile } from '../context/AuthContext';

export function downloadDetectionPdf(detection: DetectionRecord, user: UserProfile | null) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  // Header bar
  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, pageWidth, 72, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AgriVision AI — Crop Pathology Report', 40, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Report #AGV-${detection.id}  |  Generated ${new Date().toLocaleDateString()}`, 40, 56);

  y = 98;
  doc.setTextColor(15, 31, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Farmer & Plot Metadata', 40, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  doc.text(`Farmer: ${user?.fullName || 'Registered Grower'} (${user?.email || 'N/A'})`, 40, y);
  y += 15;
  doc.text(`Location: ${user?.farmLocation || 'Not specified'}`, 40, y);
  y += 15;
  doc.text(`Crop Inspected: ${detection.cropType}   |   File: ${detection.imageName}`, 40, y);
  y += 15;
  doc.text(`Scan Date: ${new Date(detection.createdAt).toLocaleString()}`, 40, y);

  y += 24;
  doc.setDrawColor(209, 213, 219);
  doc.line(40, y, pageWidth - 40, y);
  y += 22;

  // Classification result
  doc.setTextColor(15, 31, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Diagnosis: ${detection.predictedDisease}`, 40, y);
  y += 18;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Status: ${detection.status}   |   Confidence: ${detection.confidence.toFixed(1)}%   |   Severity: ${detection.severity}`,
    40,
    y
  );
  y += 20;

  // Optional embedded leaf image
  if (detection.imageDataUrl && detection.imageDataUrl.startsWith('data:image/')) {
    try {
      const format = detection.imageDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(detection.imageDataUrl, format, 40, y, 180, 135);
      y += 150;
    } catch {
      // Skip image embedding if browser cannot decode format into jsPDF
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 31, 20);
  doc.text('Pathology Summary', 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  const descLines = doc.splitTextToSize(detection.description, pageWidth - 80);
  doc.text(descLines, 40, y);
  y += descLines.length * 14 + 14;

  if (detection.symptoms.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 31, 20);
    doc.text('Observed Leaf Symptoms', 40, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);
    for (const symptom of detection.symptoms) {
      const lines = doc.splitTextToSize(`• ${symptom}`, pageWidth - 90);
      if (y + lines.length * 14 > 770) {
        doc.addPage();
        y = 48;
      }
      doc.text(lines, 46, y);
      y += lines.length * 14 + 4;
    }
    y += 10;
  }

  if (detection.nextSteps.length > 0) {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 31, 20);
    doc.text('Recommended Cultural & IPM Next Steps', 40, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);
    for (const step of detection.nextSteps) {
      const lines = doc.splitTextToSize(`• ${step}`, pageWidth - 90);
      if (y + lines.length * 14 > 770) {
        doc.addPage();
        y = 48;
      }
      doc.text(lines, 46, y);
      y += lines.length * 14 + 4;
    }
  }

  y += 18;
  if (y > 760) {
    doc.addPage();
    y = 48;
  }
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  const disclaimer = doc.splitTextToSize(
    `AI Model: ${detection.modelUsed}. Notice: Automated vision screening supports early scouting and is not a substitute for laboratory assay or local Krishi Vigyan Kendra (KVK) extension verification before applying regulated crop protection inputs.`,
    pageWidth - 80
  );
  doc.text(disclaimer, 40, y);

  doc.save(`agrivision-report-${detection.id}.pdf`);
}
