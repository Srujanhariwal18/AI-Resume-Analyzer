import jsPDF from "jspdf";

export function generatePdfReport(result) {
  if (!result) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  // Helper for adding new page when reaching page bottom
  const checkNewPage = (needed = 15) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = 20;
    }
  };

  // Header Banner
  doc.setFillColor(15, 23, 42); // Navy 900
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("AI Resume Audit Report", margin, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  const dateStr = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  doc.text(
    `File: ${result.resumeFileName || "Resume"} | Generated: ${dateStr}`,
    margin,
    21,
  );

  y = 36;

  // Score Cards Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, "FD");

  // Overall Score
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text("OVERALL SCORE", margin + 10, y + 9);

  doc.setFontSize(16);
  if (result.overallScore >= 75) {
    doc.setTextColor(16, 185, 129); // Emerald
  } else if (result.overallScore >= 50) {
    doc.setTextColor(245, 158, 11); // Amber
  } else {
    doc.setTextColor(239, 68, 68); // Red
  }
  doc.text(`${result.overallScore} / 100`, margin + 10, y + 18);

  // Job Match Score (if present)
  if (result.jobMatch) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text("JOB MATCH SCORE", margin + 80, y + 9);

    doc.setFontSize(16);
    const mScore = result.jobMatch.matchScore;
    if (mScore >= 75) {
      doc.setTextColor(16, 185, 129);
    } else if (mScore >= 50) {
      doc.setTextColor(245, 158, 11);
    } else {
      doc.setTextColor(239, 68, 68);
    }
    doc.text(`${mScore}%`, margin + 80, y + 18);
  }

  y += 32;

  // Helper section renderer
  const renderSection = (title, items, color = [30, 41, 59]) => {
    if (!items || items.length === 0) return;
    checkNewPage(20);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(title, margin, y);
    y += 4;

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    items.forEach((item) => {
      checkNewPage(10);
      const lines = doc.splitTextToSize(`• ${item}`, contentWidth - 4);
      checkNewPage(lines.length * 4.5);
      doc.text(lines, margin + 2, y);
      y += lines.length * 4.5;
    });

    y += 4;
  };

  renderSection("Resume Strengths", result.strengths, [16, 185, 129]);
  renderSection("ATS Structural Warnings", result.atsWarnings, [239, 68, 68]);
  renderSection(
    "Formatting & Visual Layout Issues",
    result.formattingIssues,
    [245, 158, 11],
  );

  // Skill Matching Breakdown
  if (result.jobMatch || (result.jobMatches && result.jobMatches.length > 0)) {
    for (const mainMatch of result.jobMatches?.length
      ? result.jobMatches
      : [result.jobMatch]) {
      checkNewPage(35);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(79, 70, 229);
      doc.text(mainMatch.title + " - " + mainMatch.matchScore + "%", margin, y);
      y += 4;
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, margin + contentWidth, y);
      y += 6;

      if (mainMatch.matchedSkills && mainMatch.matchedSkills.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(16, 185, 129);
        doc.text("Matched Skills:", margin, y);
        y += 4.5;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        const matchedText = mainMatch.matchedSkills.join(", ");
        const lines = doc.splitTextToSize(matchedText, contentWidth - 4);
        checkNewPage(lines.length * 4);
        doc.text(lines, margin + 2, y);
        y += lines.length * 4 + 3;
      }

      if (mainMatch.missingSkills && mainMatch.missingSkills.length > 0) {
        checkNewPage(15);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(239, 68, 68);
        doc.text("Missing / Recommended Skills:", margin, y);
        y += 4.5;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        const missingText = mainMatch.missingSkills.join(", ");
        const lines = doc.splitTextToSize(missingText, contentWidth - 4);
        checkNewPage(lines.length * 4);
        doc.text(lines, margin + 2, y);
        y += lines.length * 4 + 3;
      }
      y += 4;
    }
  }

  // Bullet Improvements
  if (result.bulletImprovements && result.bulletImprovements.length > 0) {
    checkNewPage(30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(79, 70, 229);
    doc.text("Bullet Point Rewrites & Quantifications", margin, y);
    y += 4;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, margin + contentWidth, y);
    y += 6;

    result.bulletImprovements.forEach((bullet, index) => {
      checkNewPage(25);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);

      const origLines = doc.splitTextToSize(
        `Original: ${bullet.original}`,
        contentWidth - 10,
      );
      const suggLines = doc.splitTextToSize(
        `Suggested: ${bullet.suggested}`,
        contentWidth - 10,
      );
      const reasonLines = doc.splitTextToSize(
        `Reason: ${bullet.reason}`,
        contentWidth - 10,
      );

      const boxHeight =
        (origLines.length + suggLines.length + reasonLines.length) * 4 + 8;
      checkNewPage(boxHeight + 5);

      doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, "FD");

      let innerY = y + 5;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(239, 68, 68);
      doc.text(origLines, margin + 4, innerY);
      innerY += origLines.length * 4;

      doc.setFont("helvetica", "bold");
      doc.setTextColor(16, 185, 129);
      doc.text(suggLines, margin + 4, innerY);
      innerY += suggLines.length * 4;

      doc.setFont("helvetica", "italic");
      doc.setTextColor(100, 116, 139);
      doc.text(reasonLines, margin + 4, innerY);

      y += boxHeight + 5;
    });
  }

  // Footer on all pages
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${totalPages} • AI Resume Analyzer`,
      margin,
      pageHeight - 8,
    );
  }

  const cleanName = (result.resumeFileName || "Resume").replace(
    /\.[^/.]+$/,
    "",
  );
  doc.save(`${cleanName}_Analysis_Report.pdf`);
}
