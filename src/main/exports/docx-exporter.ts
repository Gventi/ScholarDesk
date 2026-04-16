import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx'
import fs from 'fs'
import { getAllPapers } from '../database/papers-repo'
import { getProjectById } from '../database/projects-repo'
import { getMatrixData } from '../database/matrix-repo'
import { formatAPA7 } from '../citations/apa7-formatter'

function citationParagraph(citation: string): Paragraph {
  return new Paragraph({
    indent: { left: 720, hanging: 720 },
    spacing: { after: 120 },
    children: [new TextRun({ text: citation, font: 'Times New Roman', size: 24 })]
  })
}

export async function exportReferenceList(savePath: string): Promise<void> {
  const papers = getAllPapers()
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: 'References', bold: true })]
    }),
    ...papers.map(p => citationParagraph(formatAPA7(p)))
  ]

  const doc = new Document({
    sections: [{ properties: {}, children }]
  })
  const buffer = await Packer.toBuffer(doc)
  fs.writeFileSync(savePath, buffer)
}

export async function exportProjectReport(projectId: string, savePath: string): Promise<void> {
  const project = getProjectById(projectId)
  if (!project) throw new Error('Project not found')

  const { columns, rows } = getMatrixData(projectId)
  const papers = getAllPapers()
  const projectPaperIds = new Set(rows.map(r => r.paper_id))
  const projectPapers = papers.filter(p => projectPaperIds.has(p.id))

  const children: Paragraph[] = []

  // Title
  children.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text: project.name, bold: true })]
  }))

  if (project.description) {
    children.push(new Paragraph({
      children: [new TextRun({ text: project.description, italics: true })]
    }))
  }

  // Matrix table
  if (columns.length > 0 && rows.length > 0) {
    children.push(new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: 'Evidence Matrix' })]
    }))

    const headerCells = ['Paper', ...columns.map(c => c.name)].map(label =>
      new TableCell({
        width: { size: 20, type: WidthType.PERCENTAGE },
        children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 18 })] })]
      })
    )

    const tableRows = [new TableRow({ children: headerCells })]
    for (const row of rows) {
      const cells = [
        new TableCell({
          children: [new Paragraph({ children: [new TextRun({ text: row.paper_title || '', size: 18 })] })]
        }),
        ...columns.map(col =>
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: row.cells[col.id]?.value || '', size: 18 })] })]
          })
        )
      ]
      tableRows.push(new TableRow({ children: cells }))
    }

    children.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: tableRows
    }) as unknown as Paragraph)
  }

  // References
  children.push(new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 480 },
    children: [new TextRun({ text: 'References' })]
  }))
  projectPapers.forEach(p => children.push(citationParagraph(formatAPA7(p))))

  const doc = new Document({ sections: [{ properties: {}, children }] })
  const buffer = await Packer.toBuffer(doc)
  fs.writeFileSync(savePath, buffer)
}
