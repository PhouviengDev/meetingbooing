
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, differenceInMinutes } from 'date-fns';
import type { Meeting, Person } from './types';
import { phetsarathOTBase64 } from '@/lib/fonts/phetsarath-OT';

// Extend jsPDF with autoTable
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

const companyLogo = 'https://res.cloudinary.com/dde9imf5w/image/upload/v1769248221/CSE_Logo-removebg-preview_h0x0bs.png';

const meetingTypeTranslations: { [key: string]: string } = {
  "Chairman Committee": "ຄະນະປະທານ",
  "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
  "Director Committee": "ຄະນະຜູ້ອຳນວຍການ",
  "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
};

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    try {
        const response = await fetch(`/api/image-proxy?url=${encodeURIComponent(url)}`);
        if (!response.ok) {
            let errorDetails = `Status: ${response.status}`;
            try {
                const text = await response.text();
                if(text) {
                  errorDetails += `, Body: ${text}`;
                }
            } catch (e) {
                // Ignore if we can't read the body
            }
            console.error(`Failed to fetch image via proxy: ${errorDetails}`);
            return null;
        }
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching image via proxy:", error);
        return null;
    }
};

const addHeader = async (doc: jsPDFWithAutoTable, meetingDate: Date, fontName: string) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const logoWidth = 22;
    const logoHeight = 22;
    const logoX = 15;
    const logoY = 10;

    try {
        const logoBase64 = await fetchImageAsBase64(companyLogo);
        if (logoBase64) {
            doc.addImage(logoBase64, 'PNG', logoX, logoY, logoWidth, logoHeight);
        }
    } catch (error) {
        console.error("Error adding logo to PDF:", error);
    }
    
    doc.setFont(fontName, 'bold');
    doc.setFontSize(7);
    doc.setTextColor(0, 0, 0);
    doc.text('CS ENERGY CO.,LTD', logoX + logoWidth / 2, logoY + logoHeight + 2, { align: 'center' });
    
    doc.setFont(fontName, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(26, 115, 232); // Blue color
    const headerLine1 = 'ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ';
    const headerLine2 = 'ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ';
    doc.text(headerLine1, pageWidth - 14, 12, { align: 'right' });
    doc.text(headerLine2, pageWidth - 14, 17, { align: 'right' });
    
    doc.setTextColor(0, 0, 0);

    const lineY = 36;
    const lineDrop = 4;
    const slantWidth = 20;
    const leftMargin = 14;
    const rightMargin = 14;
    const slantStartOffset = 40;

    const diagonalStartX = leftMargin + slantStartOffset;
    const diagonalEndX = diagonalStartX + slantWidth;

    doc.setDrawColor(26, 115, 232);

    // Thick Line (bottom)
    const thickLineY = lineY;
    doc.setLineWidth(1.5);
    doc.line(leftMargin, thickLineY, diagonalStartX, thickLineY); // Left horizontal part
    doc.line(diagonalStartX, thickLineY, diagonalEndX, thickLineY + lineDrop); // Slanted part (downwards)
    doc.line(diagonalEndX, thickLineY + lineDrop, pageWidth - rightMargin, thickLineY + lineDrop); // Right horizontal part

    // Thin Line (top)
    const thinLineY = lineY - 2.5; // Position it above the thick line
    doc.setLineWidth(0.6);
    doc.line(leftMargin, thinLineY, diagonalStartX, thinLineY); // Left horizontal part
    doc.line(diagonalStartX, thinLineY, diagonalEndX, thinLineY + lineDrop); // Slanted part (downwards)
    doc.line(diagonalEndX, thinLineY + lineDrop, pageWidth - rightMargin, thinLineY + lineDrop); // Right horizontal part
    
    doc.setDrawColor(0, 0, 0);
    
    const titleY = lineY + 14;
    doc.setFontSize(14);
    doc.setFont(fontName, 'bold');
    
    const titleLine1 = 'ວາລະກອງປະຊຸມ ແລະ ແຜນວຽກຂອງ';
    const titleLine2 = 'ຄະນະຜູ້ອຳນວຍການ ແລະ ຄະນະຝ່າຍ';
    doc.text(titleLine1, pageWidth / 2, titleY, { align: 'center' });
    doc.text(titleLine2, pageWidth / 2, titleY + 6, { align: 'center' });

    const titleWidth1 = doc.getTextWidth(titleLine1);
    const titleWidth2 = doc.getTextWidth(titleLine2);
    doc.setLineWidth(0.3);
    doc.line((pageWidth - titleWidth1) / 2, titleY + 1, (pageWidth + titleWidth1) / 2, titleY + 1);
    doc.line((pageWidth - titleWidth2) / 2, titleY + 7, (pageWidth + titleWidth2) / 2, titleY + 7);


    doc.setFont(fontName, 'normal');

    const dateY = titleY + 6 + 10;
    doc.setFontSize(12);
    const dateText = `ວັນທີ ${format(meetingDate, 'dd/MM/yyyy')}`;
    const dateTextWidth = doc.getTextWidth(dateText);
    doc.text(dateText, pageWidth / 2, dateY, { align: 'center' });
    doc.setLineWidth(0.3);
    doc.line((pageWidth - dateTextWidth) / 2, dateY + 1, (pageWidth + dateTextWidth) / 2, dateY + 1);

    const introY = dateY + 8;
    doc.setFontSize(10);
    doc.text('ຂ້າພະເຈົ້າ ໃນນາມ ຝ່າຍຫ້ອງການ-ບໍລິຫານ ປະຈຳສຳນັກງານໃຫຍ່ ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈຳກັດ, ຂໍແຈ້ງວາລະກອງປະຊຸມ ແລະ ແຜນວຽກ ດັ່ງນີ້:', pageWidth / 2, introY, { align: 'center' });
};

const addFooter = async (doc: jsPDFWithAutoTable, fontName: string) => {
    const pageCount = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        
        const footerHeight = 22; 
        const footerStartY = pageHeight - footerHeight;

        // Blue background for footer
        doc.setFillColor(26, 115, 232); 
        doc.rect(0, footerStartY, pageWidth, footerHeight, 'F');
        
        // Double white lines
        doc.setDrawColor(255, 255, 255);
        
        const lineY = footerStartY + 8;
        const slantHeight = 4;
        const rightMargin = 14;
        const leftMargin = 14;
        const slantWidth = 20;

        const x2 = pageWidth - rightMargin - 40; // End of slant
        const x1 = x2 - slantWidth; // Start of slant
        const x3 = pageWidth - rightMargin; // End of line

        // Thin line
        doc.setLineWidth(0.6);
        const thinLineY = lineY;
        doc.line(leftMargin, thinLineY, x1, thinLineY); // Left horizontal part
        doc.line(x1, thinLineY, x2, thinLineY - slantHeight); // Slanted part (upwards)
        doc.line(x2, thinLineY - slantHeight, x3, thinLineY - slantHeight); // Right horizontal part


        // Thick line
        doc.setLineWidth(1.5);
        const thickLineY = lineY + 2.5;
        doc.line(leftMargin, thickLineY, x1, thickLineY); // Left horizontal part
        doc.line(x1, thickLineY, x2, thickLineY - slantHeight); // Slanted part (upwards)
        doc.line(x2, thickLineY - slantHeight, x3, thickLineY - slantHeight); // Right horizontal part
        
        doc.setDrawColor(0, 0, 0);
        
        doc.setTextColor(255, 255, 255);
        
        const footerTextYStart = footerStartY + 12;
        
        doc.setFontSize(8);
        doc.setFont(fontName, 'bold');
        doc.text('ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈຳກັດ', 18, footerTextYStart);
        
        doc.setFont(fontName, 'normal');
        doc.setFontSize(7);
        doc.text('ຕັ້ງຢູ່ອາຄານ ຈະເລີນເຊກອງ ພະລັງງານ, ຖະໜົນ ໜອງບອນ, ໜ່ວຍ 8, ບ້ານ ໜອງບອນ, ເມືອງ ໄຊເສດຖາ, ນະຄອນຫຼວງວຽງຈັນ, ສປປ ລາວ', 18, footerTextYStart + 3);
        doc.text('CSE Building, Nongbone Road, Unit 8, Nongbone Village, Saysettha District, Vientiane Capital, Lao PDR', 18, footerTextYStart + 6);
        doc.text('Tel: (+856 021) 417788, 417789 Email: headoffice@csenergy.la', 18, footerTextYStart + 9);
    }
};


const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const getNames = (people: Person | Person[] | undefined): string => {
    if (!people) return '';
    if (Array.isArray(people)) return people.map(p => p.name).join(',\n');
    if (typeof people === 'object' && 'name' in people) return (people as Person).name;
    return '';
};

const getCoordinatorNames = (coordinator: Person | Person[] | undefined): string => {
    if (!coordinator) return '';
    if (Array.isArray(coordinator)) return coordinator.map(p => p.name).join(',\n');
    if (typeof coordinator === 'object' && 'name' in coordinator) return (coordinator as Person).name;
    return '';
};

export const generatePdf = async (meetings: Meeting[]) => {
    const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
    }) as jsPDFWithAutoTable;

    let fontName = 'Helvetica'; // Default font

    // Try to add and use the custom Lao font
    try {
      if (phetsarathOTBase64 && phetsarathOTBase64.trim() !== '') {
        const base64String = phetsarathOTBase64.split(',')[1] || phetsarathOTBase64;
        doc.addFileToVFS('Phetsarath-OT.ttf', base64String);
        doc.addFont('Phetsarath-OT.ttf', 'Phetsarath-OT', 'normal');
        doc.addFont('Phetsarath-OT.ttf', 'Phetsarath-OT', 'bold');
        fontName = 'Phetsarath-OT'; // Use the custom font if loading is successful
      }
    } catch (e) {
      console.error("Failed to load custom Lao font. Falling back to default. Error:", e);
      // fontName remains 'Helvetica'
    }
    
    doc.setFont(fontName);
    
    const meetingDate = meetings.length > 0 ? new Date(meetings[0].startTime) : new Date();

    const groupedMeetings = meetings.reduce((acc, meeting) => {
        const type = meeting.title || 'Uncategorized';
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(meeting);
        return acc;
    }, {} as Record<string, Meeting[]>);

    const meetingTypesOrder = [
        "Chairman Committee",
        "Vice Chairman Committee",
        "Director Committee",
        "Department and Section Committee"
    ];

    let startY = 80;

    await addHeader(doc, meetingDate, fontName);

    let groupIndex = 0;
    for (const type of meetingTypesOrder) {
        if (groupedMeetings[type]) {
            const meetingsForType = groupedMeetings[type];

            const tableData = meetingsForType.map((meeting, index) => {
                const attendees = Array.isArray(meeting.attendees) ? meeting.attendees.map((a, i) => `${i + 1}. ${a.name}`).join('\n') : '';
                const durationInMinutes = differenceInMinutes(new Date(meeting.endTime), new Date(meeting.startTime));
                let durationText = '';
                const hours = Math.floor(durationInMinutes / 60);
                const minutes = durationInMinutes % 60;
                
                if (hours > 0) {
                    durationText += `${hours} ຊົ່ວໂມງ`;
                    if (minutes > 0) durationText += ` ${minutes} ນາທີ`;
                } else {
                    durationText = `${minutes} ນາທີ`;
                }

                const presenterNames = getNames(meeting.presenter);
                const coordinatorNames = getCoordinatorNames(meeting.coordinator);
                
                return [
                    index + 1,
                    `${format(new Date(meeting.startTime), 'HH:mm')}-${format(new Date(meeting.endTime), 'HH:mm')}`,
                    durationText,
                    meeting.description || '',
                    attendees,
                    presenterNames,
                    meeting.isOnlineMeeting ? 'Microsoft Teams' : `${meeting.room.name}`,
                    coordinatorNames,
                ];
            });
            
            autoTable(doc, {
                startY: startY,
                head: [[{
                  content: `${romanNumerals[groupIndex] || ''}. ${meetingTypeTranslations[type] || type}`,
                  styles: { halign: 'left', valign: 'top' }
                }]],
                theme: 'plain',
                styles: {
                    font: fontName,
                    fontStyle: 'bold',
                    fontSize: 12,
                },
                didDrawPage: (data) => {
                    if (data.pageNumber === 1 && data.cursor?.y && data.cursor.y > startY) return;
                    addHeader(doc, meetingDate, fontName);
                },
                marginBottom: 25,
            });
            
            startY = (doc as any).lastAutoTable.finalY;

            autoTable(doc, {
                startY: startY,
                head: [['ລຳດັບ', 'ເວລາ', 'ກຳນົດເວລາ', 'ບົດລາຍງານ', 'ຜູ້ເຂົ້າຮ່ວມ', 'ຜູ້ຮັບຜິດຊອບ/\nນຳສະເໜີ', 'ສະຖານທີ່/\nຫ້ອງປະຊຸມ', 'ຮັບຜິດຊອບ/\nປະສານງານ']],
                body: tableData,
                theme: 'grid',
                styles: {
                    font: fontName,
                    fontSize: 9,
                    cellPadding: 2,
                    lineWidth: 0.1,
                    lineColor: [0, 0, 0],
                    valign: 'top',
                },
                headStyles: {
                    fillColor: [224, 224, 224],
                    textColor: 0,
                    fontStyle: 'bold',
                    font: fontName,
                    halign: 'center',
                    valign: 'top',
                    fontSize: 10,
                },
                columnStyles: {
                    0: { cellWidth: 17, halign: 'center' },
                    1: { cellWidth: 27, halign: 'center' },
                    2: { cellWidth: 25, halign: 'center' },
                    3: { cellWidth: 63 },
                    4: { cellWidth: 40 },
                    5: { cellWidth: 30, halign: 'center' },
                    6: { cellWidth: 30, halign: 'center' },
                    7: { cellWidth: 30, halign: 'center' },
                },
                didDrawPage: (data) => {
                    if (data.pageNumber === 1 && data.cursor?.y && data.cursor.y > startY) return;
                     addHeader(doc, meetingDate, fontName);
                },
                willDrawPage: (data) => {
                  if (data.pageNumber > 1) {
                    data.settings.startY = 80;
                  }
                },
                marginBottom: 25,
            });
            
            startY = (doc as any).lastAutoTable.finalY + 1;
            groupIndex++;
        }
    }
    
    await addFooter(doc, fontName);
    
    doc.save(`meetings-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};
