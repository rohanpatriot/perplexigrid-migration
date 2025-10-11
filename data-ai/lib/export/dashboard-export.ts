import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export interface ExportOptions {
  title?: string;
  subtitle?: string;
  includeTimestamp?: boolean;
  includeBranding?: boolean;
  quality?: number;
  format?: 'a4' | 'letter' | 'a3';
  orientation?: 'portrait' | 'landscape';
}

export interface ExportProgress {
  stage: 'preparing' | 'capturing' | 'generating' | 'complete';
  progress: number;
  message: string;
}

/**
 * Export dashboard as PNG image
 */
export async function exportDashboardAsPNG(
  element: HTMLElement,
  filename: string = 'dashboard',
  options: ExportOptions = {},
  onProgress?: (progress: ExportProgress) => void
): Promise<void> {
  try {
    onProgress?.({
      stage: 'preparing',
      progress: 10,
      message: 'Preparing dashboard for export...',
    });

    // Configure html2canvas options
    const canvasOptions = {
      allowTaint: true,
      useCORS: true,
      scale: options.quality || 2,
      backgroundColor: '#ffffff',
      logging: false,
      width: element.scrollWidth,
      height: element.scrollHeight,
      scrollX: 0,
      scrollY: 0,
    };

    onProgress?.({
      stage: 'capturing',
      progress: 30,
      message: 'Capturing dashboard screenshot...',
    });

    // Capture the dashboard
    const canvas = await html2canvas(element, canvasOptions);

    onProgress?.({
      stage: 'generating',
      progress: 80,
      message: 'Generating PNG file...',
    });

    // Add branding and metadata if requested
    if (options.includeBranding || options.includeTimestamp || options.title) {
      const finalCanvas = await addBrandingToCanvas(canvas, options);
      downloadCanvas(finalCanvas, `${filename}.png`);
    } else {
      downloadCanvas(canvas, `${filename}.png`);
    }

    onProgress?.({
      stage: 'complete',
      progress: 100,
      message: 'PNG export complete!',
    });

  } catch (error) {
    console.error('PNG export failed:', error);
    throw new Error(`Failed to export PNG: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Export dashboard as PDF
 */
export async function exportDashboardAsPDF(
  element: HTMLElement,
  filename: string = 'dashboard',
  options: ExportOptions = {},
  onProgress?: (progress: ExportProgress) => void
): Promise<void> {
  try {
    onProgress?.({
      stage: 'preparing',
      progress: 10,
      message: 'Preparing dashboard for PDF export...',
    });

    // Configure PDF dimensions
    const format = options.format || 'a4';
    const orientation = options.orientation || 'landscape';
    
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;

    onProgress?.({
      stage: 'capturing',
      progress: 30,
      message: 'Capturing dashboard screenshot...',
    });

    // Capture the dashboard
    const canvas = await html2canvas(element, {
      allowTaint: true,
      useCORS: true,
      scale: options.quality || 1.5,
      backgroundColor: '#ffffff',
      logging: false,
    });

    onProgress?.({
      stage: 'generating',
      progress: 60,
      message: 'Generating PDF document...',
    });

    // Add header with title and branding
    if (options.includeBranding !== false) {
      addPDFHeader(pdf, options, pageWidth, margin);
    }

    // Calculate image dimensions to fit page
    const imgWidth = pageWidth - (margin * 2);
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    // Check if image fits on one page
    const availableHeight = pageHeight - margin - (options.includeBranding !== false ? 40 : 20);
    
    if (imgHeight <= availableHeight) {
      // Single page
      const yPosition = options.includeBranding !== false ? 50 : margin;
      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.95),
        'JPEG',
        margin,
        yPosition,
        imgWidth,
        imgHeight
      );
    } else {
      // Multiple pages
      const pagesNeeded = Math.ceil(imgHeight / availableHeight);
      const pageImgHeight = availableHeight;
      const pageCanvasHeight = (canvas.height * pageImgHeight) / imgHeight;

      for (let page = 0; page < pagesNeeded; page++) {
        if (page > 0) {
          pdf.addPage();
          if (options.includeBranding !== false) {
            addPDFHeader(pdf, options, pageWidth, margin);
          }
        }

        const sourceY = page * pageCanvasHeight;
        const sourceHeight = Math.min(pageCanvasHeight, canvas.height - sourceY);
        
        // Create a temporary canvas for this page
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sourceHeight;
        
        const pageCtx = pageCanvas.getContext('2d')!;
        pageCtx.drawImage(
          canvas,
          0, sourceY, canvas.width, sourceHeight,
          0, 0, canvas.width, sourceHeight
        );

        const yPosition = options.includeBranding !== false ? 50 : margin;
        pdf.addImage(
          pageCanvas.toDataURL('image/jpeg', 0.95),
          'JPEG',
          margin,
          yPosition,
          imgWidth,
          pageImgHeight
        );
      }
    }

    // Add footer
    if (options.includeTimestamp !== false) {
      addPDFFooter(pdf, pageWidth, pageHeight, margin);
    }

    onProgress?.({
      stage: 'generating',
      progress: 90,
      message: 'Finalizing PDF...',
    });

    // Save the PDF
    pdf.save(`${filename}.pdf`);

    onProgress?.({
      stage: 'complete',
      progress: 100,
      message: 'PDF export complete!',
    });

  } catch (error) {
    console.error('PDF export failed:', error);
    throw new Error(`Failed to export PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Export individual widget as PNG
 */
export async function exportWidgetAsPNG(
  widgetElement: HTMLElement,
  widgetTitle: string,
  filename?: string,
  options: ExportOptions = {}
): Promise<void> {
  try {
    const canvas = await html2canvas(widgetElement, {
      allowTaint: true,
      useCORS: true,
      scale: options.quality || 3,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const finalCanvas = await addBrandingToCanvas(canvas, {
      ...options,
      title: widgetTitle,
      includeBranding: true,
    });

    const exportFilename = filename || `widget-${widgetTitle.toLowerCase().replace(/\s+/g, '-')}`;
    downloadCanvas(finalCanvas, `${exportFilename}.png`);

  } catch (error) {
    console.error('Widget PNG export failed:', error);
    throw new Error(`Failed to export widget PNG: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Add branding and metadata to canvas
 */
async function addBrandingToCanvas(
  originalCanvas: HTMLCanvasElement,
  options: ExportOptions
): Promise<HTMLCanvasElement> {
  const padding = 40;
  const headerHeight = options.title || options.includeBranding ? 80 : 0;
  const footerHeight = options.includeTimestamp ? 40 : 0;
  
  const newCanvas = document.createElement('canvas');
  newCanvas.width = originalCanvas.width + (padding * 2);
  newCanvas.height = originalCanvas.height + headerHeight + footerHeight + (padding * 2);
  
  const ctx = newCanvas.getContext('2d')!;
  
  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, newCanvas.width, newCanvas.height);
  
  // Add header
  if (headerHeight > 0) {
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    
    if (options.title) {
      ctx.fillText(options.title, padding, padding + 30);
    }
    
    if (options.subtitle) {
      ctx.font = '16px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#6b7280';
      ctx.fillText(options.subtitle, padding, padding + 55);
    }
    
    if (options.includeBranding) {
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#3b82f6';
      ctx.textAlign = 'right';
      ctx.fillText('PerplexiGrid', newCanvas.width - padding, padding + 30);
    }
  }
  
  // Add original canvas
  ctx.drawImage(originalCanvas, padding, padding + headerHeight);
  
  // Add footer
  if (footerHeight > 0) {
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.textAlign = 'center';
    const timestamp = new Date().toLocaleString();
    ctx.fillText(
      `Generated on ${timestamp}`,
      newCanvas.width / 2,
      newCanvas.height - padding + 20
    );
  }
  
  return newCanvas;
}

/**
 * Add header to PDF
 */
function addPDFHeader(
  pdf: jsPDF,
  options: ExportOptions,
  pageWidth: number,
  margin: number
): void {
  pdf.setFontSize(20);
  pdf.setTextColor(31, 41, 55);
  
  if (options.title) {
    pdf.text(options.title, margin, margin + 15);
  }
  
  if (options.subtitle) {
    pdf.setFontSize(12);
    pdf.setTextColor(107, 114, 128);
    pdf.text(options.subtitle, margin, margin + 25);
  }
  
  if (options.includeBranding !== false) {
    pdf.setFontSize(14);
    pdf.setTextColor(59, 130, 246);
    pdf.text('PerplexiGrid', pageWidth - margin - 30, margin + 15);
  }
  
  // Add line separator
  pdf.setDrawColor(229, 231, 235);
  pdf.line(margin, margin + 35, pageWidth - margin, margin + 35);
}

/**
 * Add footer to PDF
 */
function addPDFFooter(
  pdf: jsPDF,
  pageWidth: number,
  pageHeight: number,
  margin: number
): void {
  pdf.setFontSize(10);
  pdf.setTextColor(156, 163, 175);
  const timestamp = new Date().toLocaleString();
  const text = `Generated on ${timestamp}`;
  const textWidth = pdf.getTextWidth(text);
  pdf.text(text, (pageWidth - textWidth) / 2, pageHeight - margin + 5);
}

/**
 * Download canvas as image
 */
function downloadCanvas(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}