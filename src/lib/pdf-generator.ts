import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, differenceInMinutes } from 'date-fns';
import type { Meeting, Person } from './types';
import { notoSansLaoBase64 } from '@/lib/fonts/phetsarath-ot';

// Extend jsPDF with autoTable
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

const companyLogo = 'https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg';

const meetingTypeTranslations: { [key: string]: string } = {
  "Chairman Committee": "ຄະນະປະທານ",
  "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
  "Director Committee": "ຄະນະຜູ້ອໍານວຍການ",
  "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
};

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            console.error(`Failed to fetch image: ${response.statusText}`);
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
        console.error("Error fetching image:", error);
        return null;
    }
};


const addHeader = async (doc: jsPDFWithAutoTable, meetingDate: Date, fontName: string) => {
    const pageWidth = doc.internal.pageSize.getWidth();

    try {
        const logoBase64 = await fetchImageAsBase64(companyLogo);
        if (logoBase64) {
            doc.addImage(logoBase64, 'JPEG', 14, 10, 40, 15);
        }
    } catch (error) {
        console.error("Error adding logo to PDF:", error);
    }
    
    doc.setFont(fontName, 'normal');
    doc.setFontSize(10);
    doc.text('ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ', pageWidth / 2, 15, { align: 'center' });
    doc.text('ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ', pageWidth / 2, 22, { align: 'center' });
    
    doc.setDrawColor(0, 0, 0);
    doc.line(14, 25, pageWidth - 28, 25);

    doc.setFontSize(14);
    doc.setFont(fontName, 'bold');
    doc.text('ວາລະກອງປະຊຸມ ແລະ ແຜນວຽກ', pageWidth / 2, 35, { align: 'center' });
    doc.text('ຄະນະຜູ້ອໍານວຍການ ແລະ ຄະນະຝ່າຍ', pageWidth / 2, 43, { align: 'center' });
    doc.setFont(fontName, 'normal');

    doc.setFontSize(12);
    doc.text(`ວັນທີ ${format(meetingDate, 'dd/MM/yyyy')}`, pageWidth / 2, 51, { align: 'center' });

    doc.setFontSize(10);
    doc.text('ຂ້າພະເຈົ້າ ໃນນາມ ຝ່າຍຫ້ອງການ-ບໍລິຫານ ປະຈຳສຳນັກງານໃຫຍ່ ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈຳກັດ, ຂໍແຈ້ງວາລະກອງປະຊຸມ ແລະ ແຜນວຽກ ດັ່ງນີ້', 14, 60);
};

const addFooter = (doc: jsPDFWithAutoTable, fontName: string) => {
    const pageCount = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFillColor(37, 99, 235);
        doc.rect(14, pageHeight - 25, pageWidth - 28, 8, 'F');
        
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.setFont(fontName, 'normal');
        
        const footerText = [
            'ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈຳກັດ',
            'ຕຶກຫ້ອງການ ຈະເລີນເຊກອງ ພະລັງງານ, ຖະໜົນ ໜອງບອນ, ໜ່ວຍ 8, ບ້ານ ໜອງບອນ, ເມືອງ ໄຊເສດຖາ, ນະຄອນຫຼວງວຽງຈັນ, ສປປ ລາວ',
            'CSE Building, Nongbone Road, Unit 8, Nongbone Village, Saysettha District, Vientiane Capital, Lao PDR',
            'Tel: (+856 21) 417786, 417789 Email: headoffice@csenergy.la'
        ];
        
        const footerYStart = pageHeight - 17;
        doc.text(footerText[0], pageWidth / 2, footerYStart, { align: 'center' });
        doc.text(footerText[1], pageWidth / 2, footerYStart + 3, { align: 'center' });
        doc.text(footerText[2], pageWidth / 2, footerYStart + 6, { align: 'center' });
        doc.text(footerText[3], pageWidth / 2, footerYStart + 9, { align: 'center' });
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
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
    }) as jsPDFWithAutoTable;

    // Use a standard, built-in font to ensure readability and prevent errors.
    // Lao characters will not display correctly with this font.
    // To enable Lao characters, a jsPDF-compatible font must be provided
    // in 'src/lib/fonts/phetsarath-ot.ts' and the font loading logic below must be re-enabled.
    let fontName = 'Helvetica';

    /*
    // --- To enable a custom Lao font ---
    // 1. Ensure `notoSansLaoBase64` in `src/lib/fonts/phetsarath-ot.ts` contains a valid, jsPDF-compatible, Base64-encoded TTF font.
    // 2. Uncomment the following try-catch block and the import statement at the top of the file.

    try {
      if (notoSansLaoBase64) {
        // jsPDF expects the raw Base64 string without the data URI prefix.
        const base64String = notoSansLaoBase64.split(',')[1] || notoSansLaoBase64;
        
        doc.addFileToVFS('NotoSansLao-Regular.ttf', base64String);
        doc.addFont('NotoSansLao-Regular.ttf', 'NotoSansLao', 'normal');
        
        // If adding the font was successful, set it as the font to use
        fontName = 'NotoSansLao';
      }
    } catch (e) {
        console.error("Error loading custom Lao font for PDF. Falling back to default.", e);
        fontName = 'Helvetica'; // Fallback
    }
    */
    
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

    let startY = 70;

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
                startY: startY + 10,
                head: [[`${romanNumerals[groupIndex] || ''}. ${meetingTypeTranslations[type] || type}`]],
                body: [],
                theme: 'plain',
                styles: {
                    font: fontName,
                    fontStyle: 'bold',
                    fontSize: 12,
                },
                didDrawPage: async (data) => {
                    if (data.pageNumber > 1) {
                        await addHeader(doc, meetingDate, fontName);
                    }
                }
            });
            
            startY = (doc as any).lastAutoTable.finalY;

            autoTable(doc, {
                startY: startY,
                head: [['ລ/ດ', 'ເວລາ', 'ກຳນົດເວລາ', 'ບົດລາຍງານ', 'ຜູ້ເຂົ້າຮ່ວມ', 'ຜູ້ຮັບຜິດຊອບ/ນຳສະເໜີ', 'ສະຖານທີ່/ຫ້ອງປະຊຸມ', 'ຮັບຜິດຊອບ/ປະສານງານ']],
                body: tableData,
                theme: 'grid',
                styles: {
                    font: fontName,
                    fontSize: 8,
                    cellPadding: 2,
                    lineWidth: 0.1,
                    lineColor: [0, 0, 0],
                    valign: 'middle',
                },
                headStyles: {
                    fillColor: [224, 224, 224],
                    textColor: 0,
                    fontStyle: 'bold',
                    halign: 'center',
                    font: fontName,
                },
                columnStyles: {
                    0: { halign: 'center', cellWidth: 10 },
                    1: { halign: 'center', cellWidth: 20 },
                    2: { halign: 'center', cellWidth: 20 },
                    3: { cellWidth: 45 },
                    4: { cellWidth: 45 },
                    5: { halign: 'left' },
                    6: { halign: 'center' },
                    7: { halign: 'left' },
                },
                didDrawPage: async (data) => {
                    if (data.pageNumber > 1) {
                       await addHeader(doc, meetingDate, fontName);
                    }
                },
            });
            
            startY = (doc as any).lastAutoTable.finalY + 15;
            groupIndex++;
        }
    }
    
    addFooter(doc, fontName);
    
    doc.save(`meetings-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}
