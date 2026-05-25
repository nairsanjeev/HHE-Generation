// Word Export Service for HHE Documents
import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  Header,
  Footer,
  PageNumber,
  Packer,
} from 'docx';
import { HHEDocument } from '../types/index.js';

// Parse HTML content and convert to docx elements
function parseHTMLToDocxElements(html: string): (Paragraph | Table)[] {
  const elements: (Paragraph | Table)[] = [];
  
  if (!html) {
    return [new Paragraph({ children: [new TextRun({ text: 'No content available.' })] })];
  }

  // Create a temporary div to parse HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  function processNode(node: Node): void {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) {
        elements.push(new Paragraph({ children: [new TextRun({ text })] }));
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const element = node as HTMLElement;
    const tagName = element.tagName.toLowerCase();

    switch (tagName) {
      case 'h3':
        elements.push(new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: element.textContent || '', bold: true, size: 28 })],
          spacing: { before: 240, after: 120 },
        }));
        break;

      case 'h4':
        elements.push(new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [new TextRun({ text: element.textContent || '', bold: true, size: 24 })],
          spacing: { before: 200, after: 100 },
        }));
        break;

      case 'p':
        elements.push(createParagraphFromElement(element));
        break;

      case 'ul':
      case 'ol':
        const listItems = element.querySelectorAll(':scope > li');
        listItems.forEach((li, index) => {
          const bullet = tagName === 'ul' ? '• ' : `${index + 1}. `;
          elements.push(new Paragraph({
            children: [new TextRun({ text: bullet + (li.textContent || '') })],
            indent: { left: 720 },
            spacing: { after: 60 },
          }));
        });
        break;

      case 'table':
        const tableElement = createTableFromElement(element);
        if (tableElement) {
          elements.push(tableElement);
        }
        break;

      case 'strong':
      case 'b':
        elements.push(new Paragraph({
          children: [new TextRun({ text: element.textContent || '', bold: true })],
        }));
        break;

      case 'em':
      case 'i':
        elements.push(new Paragraph({
          children: [new TextRun({ text: element.textContent || '', italics: true })],
        }));
        break;

      case 'br':
        elements.push(new Paragraph({ children: [] }));
        break;

      case 'div':
      case 'span':
        // Process children
        element.childNodes.forEach(child => processNode(child));
        break;

      default:
        // For other elements, try to extract text content
        if (element.textContent?.trim()) {
          elements.push(new Paragraph({
            children: [new TextRun({ text: element.textContent })],
          }));
        }
        break;
    }
  }

  tempDiv.childNodes.forEach(node => processNode(node));

  return elements.length > 0 ? elements : [new Paragraph({ children: [new TextRun({ text: 'No content available.' })] })];
}

function createParagraphFromElement(element: HTMLElement): Paragraph {
  const runs: TextRun[] = [];

  function processChildNodes(node: Node): void {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (text) {
        runs.push(new TextRun({ text }));
      }
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tagName = el.tagName.toLowerCase();

      switch (tagName) {
        case 'strong':
        case 'b':
          runs.push(new TextRun({ text: el.textContent || '', bold: true }));
          break;
        case 'em':
        case 'i':
          runs.push(new TextRun({ text: el.textContent || '', italics: true }));
          break;
        case 'u':
          runs.push(new TextRun({ text: el.textContent || '', underline: {} }));
          break;
        default:
          el.childNodes.forEach(child => processChildNodes(child));
      }
    }
  }

  element.childNodes.forEach(child => processChildNodes(child));

  return new Paragraph({
    children: runs.length > 0 ? runs : [new TextRun({ text: element.textContent || '' })],
    spacing: { after: 120 },
  });
}

function createTableFromElement(tableElement: HTMLElement): Table | null {
  const rows: TableRow[] = [];
  const tableRows = tableElement.querySelectorAll('tr');

  if (tableRows.length === 0) return null;

  tableRows.forEach((tr) => {
    const cells: TableCell[] = [];
    const cellElements = tr.querySelectorAll('th, td');

    cellElements.forEach(cell => {
      const isHeader = cell.tagName.toLowerCase() === 'th';
      cells.push(new TableCell({
        children: [new Paragraph({
          children: [new TextRun({
            text: cell.textContent || '',
            bold: isHeader,
          })],
        })],
        shading: isHeader ? { fill: 'E8E8E8' } : undefined,
      }));
    });

    if (cells.length > 0) {
      rows.push(new TableRow({ children: cells }));
    }
  });

  if (rows.length === 0) return null;

  return new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function createSectionContent(title: string, section: any): (Paragraph | Table)[] {
  const elements: (Paragraph | Table)[] = [];

  // Section title
  elements.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text: title, bold: true, size: 32, color: 'EB1700' })],
    spacing: { before: 400, after: 200 },
    border: {
      bottom: { color: 'EB1700', size: 12, style: BorderStyle.SINGLE },
    },
  }));

  // Section content
  if (section?.content) {
    const contentElements = parseHTMLToDocxElements(section.content);
    elements.push(...contentElements);
  } else {
    elements.push(new Paragraph({
      children: [new TextRun({ text: 'No content available.', italics: true, color: '666666' })],
    }));
  }

  // Add spacing after section
  elements.push(new Paragraph({ children: [], spacing: { after: 200 } }));

  return elements;
}

export async function generateWordDocument(doc: HHEDocument): Promise<Blob> {
  const sections: (Paragraph | Table)[] = [];

  // Title page content
  sections.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 1000 },
    children: [new TextRun({ text: 'HEALTH HAZARD EVALUATION', bold: true, size: 48, color: 'EB1700' })],
  }));

  sections.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 400 },
    children: [new TextRun({ text: doc.title, bold: true, size: 36 })],
  }));

  sections.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200 },
    children: [new TextRun({ text: `Document ID: ${doc.documentNumber}`, size: 24 })],
  }));

  sections.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 100 },
    children: [new TextRun({ text: `Status: ${doc.status.toUpperCase()}`, size: 24, color: '666666' })],
  }));

  sections.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 100 },
    children: [new TextRun({ text: `Created: ${new Date(doc.createdAt).toLocaleDateString()}`, size: 20 })],
  }));

  // Separator
  sections.push(new Paragraph({ children: [], spacing: { before: 600, after: 400 } }));

  // Product Information
  if (doc.escalationId) {
    sections.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: 'Product Information', bold: true, size: 32, color: 'EB1700' })],
      spacing: { before: 400, after: 200 },
      border: {
        bottom: { color: 'EB1700', size: 12, style: BorderStyle.SINGLE },
      },
    }));

    sections.push(new Paragraph({
      children: [new TextRun({ text: `Escalation ID: ${doc.escalationId}`, size: 22 })],
      spacing: { after: 60 },
    }));
  }

  // Document Sections
  const sectionMappings: { key: keyof typeof doc.sections; title: string }[] = [
    { key: 'issueDescription', title: '1. Issue Description' },
    { key: 'clinicalContext', title: '2. Clinical Context' },
    { key: 'relevantClinicalFacts', title: '3. Relevant Clinical Facts' },
    { key: 'contraindications', title: '4. Contraindications' },
    { key: 'cautionsAndWarnings', title: '5. Cautions and Warnings' },
    { key: 'directClinicalConsequences', title: '6. Direct Clinical Consequences' },
    { key: 'indirectClinicalConsequences', title: '7. Indirect Clinical Consequences' },
    { key: 'clinicalFactFinding', title: '8. Clinical Fact Finding' },
    { key: 'harmAnalysis', title: '9. Harm Analysis' },
    { key: 'medicalJudgment', title: '10. Medical Judgment' },
    { key: 'publicHealthImpact', title: '11. Public Health Impact' },
    { key: 'conclusion', title: '12. Conclusion' },
  ];

  for (const mapping of sectionMappings) {
    const section = doc.sections[mapping.key];
    if (section) {
      sections.push(...createSectionContent(mapping.title, section));
    }
  }

  // Create the document
  const wordDoc = new Document({
    creator: 'Zava HHE Agentic Application',
    title: doc.title,
    description: `Health Hazard Evaluation Document - ${doc.documentNumber}`,
    styles: {
      paragraphStyles: [
        {
          id: 'Normal',
          name: 'Normal',
          run: {
            font: 'Calibri',
            size: 22,
          },
          paragraph: {
            spacing: { line: 276 },
          },
        },
      ],
    },
    sections: [{
      properties: {},
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({ text: 'Zava - Health Hazard Evaluation', size: 18, color: '999999' }),
              ],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: 'Page ', size: 18 }),
                new TextRun({ children: [PageNumber.CURRENT], size: 18 }),
                new TextRun({ text: ' of ', size: 18 }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18 }),
                new TextRun({ text: ' | CONFIDENTIAL', size: 18, color: '999999' }),
              ],
            }),
          ],
        }),
      },
      children: sections,
    }],
  });

  // Generate the document as a blob
  const blob = await Packer.toBlob(wordDoc);
  return blob;
}

export async function downloadWordDocument(doc: HHEDocument): Promise<void> {
  const blob = await generateWordDocument(doc);
  const { saveAs } = await import('file-saver');
  const fileName = `${doc.documentNumber}_${doc.title.replace(/[^a-zA-Z0-9]/g, '_')}.docx`;
  saveAs(blob, fileName);
}

