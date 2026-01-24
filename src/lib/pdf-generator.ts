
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
  "Director Committee": "ຄະນະຜູ້ອໍານວຍການ",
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

    try {
        const logoBase64 = await fetchImageAsBase64(companyLogo);
        if (logoBase64) {
            doc.addImage(logoBase64, 'PNG', 14, 10, 40, 15);
        }
    } catch (error) {
        console.error("Error adding logo to PDF:", error);
    }
    
    doc.setFont(fontName, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(26, 115, 232);
    const headerLine1 = 'ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ';
    const headerLine2 = 'ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ';
    doc.text(headerLine1, pageWidth / 2, 15, { align: 'center' });
    doc.text(headerLine2, pageWidth / 2, 22, { align: 'center' });
    
    doc.setTextColor(0, 0, 0); // Reset text color

    const lineY = 28;
    const lineDrop = 4;
    const diagonalStart = 60;
    const diagonalEnd = 50;

    doc.setDrawColor(26, 115, 232);

    // Thick line
    doc.setLineWidth(0.8);
    doc.line(pageWidth - 14, lineY, diagonalStart, lineY);
    doc.line(diagonalStart, lineY, diagonalEnd, lineY + lineDrop);
    doc.line(diagonalEnd, lineY + lineDrop, 14, lineY + lineDrop);
    
    // Thin line (1mm below the thick line)
    doc.setLineWidth(0.3);
    doc.line(pageWidth - 14, lineY + 1, diagonalStart, lineY + 1);
    doc.line(diagonalStart, lineY + 1, diagonalEnd, lineY + lineDrop + 1);
    doc.line(diagonalEnd, lineY + lineDrop + 1, 14, lineY + lineDrop + 1);

    doc.setDrawColor(0, 0, 0); // Reset draw color
    
    doc.setFontSize(14);
    doc.setFont(fontName, 'bold');
    
    const titleLine1 = 'ວາລະກອງປະຊຸມ ແລະ ແຜນວຽກຂອງ';
    const titleLine2 = 'ຄະນະຜູ້ອຳນວຍການ ແລະ ຄະນະຝ່າຍ';
    doc.text(titleLine1, pageWidth / 2, 45, { align: 'center' });
    doc.text(titleLine2, pageWidth / 2, 51, { align: 'center' });

    const titleWidth1 = doc.getTextWidth(titleLine1);
    const titleWidth2 = doc.getTextWidth(titleLine2);
    doc.setLineWidth(0.3);
    doc.line((pageWidth - titleWidth1) / 2, 46, (pageWidth + titleWidth1) / 2, 46);
    doc.line((pageWidth - titleWidth2) / 2, 52, (pageWidth + titleWidth2) / 2, 52);


    doc.setFont(fontName, 'normal');

    doc.setFontSize(12);
    const dateText = `ວັນທີ ${format(meetingDate, 'dd/MM/yyyy')}`;
    const dateTextWidth = doc.getTextWidth(dateText);
    doc.text(dateText, pageWidth / 2, 62, { align: 'center' });
    doc.setLineWidth(0.3);
    doc.line((pageWidth - dateTextWidth) / 2, 63, (pageWidth + dateTextWidth) / 2, 63);


    doc.setFontSize(10);
    doc.text('ຂ້າພະເຈົ້າ ໃນນາມ ຝ່າຍຫ້ອງການ-ບໍລິຫານ ປະຈຳສຳນັກງານໃຫຍ່ ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈຳກັດ, ຂໍແຈ້ງວາລະກອງປະຊຸມ ແລະ ແຜນວຽກ ດັ່ງນີ້:', pageWidth / 2, 72, { align: 'center' });
};

const addFooter = (doc: jsPDFWithAutoTable, fontName: string) => {
    const pageCount = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        
        const footerHeight = 20;
        const footerStartY = pageHeight - footerHeight;

        // Blue background for footer text area
        doc.setFillColor(26, 115, 232); 
        doc.rect(0, footerStartY, pageWidth, footerHeight, 'F');
        
        // Decorative border lines on top of the blue box
        const lineOffsetY = 4; // distance from top of footer box
        const thinLineY = footerStartY + lineOffsetY;
        const thickLineY = thinLineY + 0.8; // thick line is 0.8mm below thin line
        
        const angleUp = -3;
        const diagonalStartX = pageWidth - 70;
        const diagonalEndX = pageWidth - 60;

        doc.setDrawColor(255, 255, 255); // White for border
        
        // Top line (thin)
        doc.setLineWidth(0.2);
        doc.line(14, thinLineY, diagonalStartX, thinLineY); // Left straight part
        doc.line(diagonalStartX, thinLineY, diagonalEndX, thinLineY + angleUp); // Diagonal part
        doc.line(diagonalEndX, thinLineY + angleUp, pageWidth - 14, thinLineY + angleUp); // Right straight part
        
        // Bottom line (thick)
        doc.setLineWidth(0.6);
        doc.line(14, thickLineY, diagonalStartX, thickLineY); // Left straight part
        doc.line(diagonalStartX, thickLineY, diagonalEndX, thickLineY + angleUp); // Diagonal part
        doc.line(diagonalEndX, thickLineY + angleUp, pageWidth - 14, thickLineY + angleUp); // Right straight part
        
        // Footer text
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        
        const footerTextYStart = footerStartY + 8;
        
        // Line 1: Company Name
        doc.setFont(fontName, 'bold');
        doc.text('ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈຳກັດ', 18, footerTextYStart);
        
        // Subsequent lines
        doc.setFont(fontName, 'normal');
        doc.text('ຕັ້ງຢູ່ອາຄານ ຈະເລີນເຊກອງ ພະລັງງານ, ຖະໜົນ ໜອງບອນ, ໜ່ວຍ 8, ບ້ານ ໜອງບອນ, ເມືອງ ໄຊເສດຖາ, ນະຄອນຫຼວງວຽງຈັນ, ສປປ ລາວ', 18, footerTextYStart + 4);
        doc.text('CSE Building, Nongbone Road, Unit 8, Nongbone Village, Saysettha District, Viane Capital, Lao PDR', 18, footerTextYStart + 7);
        doc.text('Tel: (+856 021) 417788, 417789 Email: headoffice@csenergy.la', 18, footerTextYStart + 10);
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

    let startY = 75;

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
                    if (data.pageNumber === 1 && data.cursor?.y && data.cursor.y > 75) return;
                    addHeader(doc, meetingDate, fontName);
                },
                marginBottom: 35,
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
                    if (data.pageNumber === 1 && data.cursor?.y && data.cursor.y > 75) return;
                     addHeader(doc, meetingDate, fontName);
                },
                willDrawPage: (data) => {
                  if (data.pageNumber > 1) {
                    data.settings.startY = 75; // Reset startY for new pages
                  }
                },
                marginBottom: 35,
            });
            
            startY = (doc as any).lastAutoTable.finalY + 15;
            groupIndex++;
        }
    }
    
    addFooter(doc, fontName);
    
    doc.save(`meetings-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};
