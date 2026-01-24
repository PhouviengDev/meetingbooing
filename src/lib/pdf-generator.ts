
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, differenceInMinutes } from 'date-fns';
import type { Meeting, Person } from './types';
import { phetsarathOTBase64 } from '@/lib/fonts/phetsarath-OT';

// Extend jsPDF with autoTable
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

// TODO: Replace these placeholder URLs with the actual links to your header and footer images.
const headerImageUrl = 'YOUR_HEADER_IMAGE_URL_HERE';
const footerImageUrl = 'YOUR_FOOTER_IMAGE_URL_HERE';

const meetingTypeTranslations: { [key: string]: string } = {
  "Chairman Committee": "ຄະນະປະທານ",
  "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
  "Director Committee": "ຄະນະຜູ້ອຳນວຍການ",
  "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
};

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    try {
        if (url === 'YOUR_HEADER_IMAGE_URL_HERE' || url === 'YOUR_FOOTER_IMAGE_URL_HERE') {
            return null;
        }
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
    const headerHeight = 80; // Adjust this value based on your header image aspect ratio

    try {
        const headerImageBase64 = await fetchImageAsBase64(headerImageUrl);
        if (headerImageBase64) {
            doc.addImage(headerImageBase64, 'PNG', 0, 0, pageWidth, headerHeight);
        } else {
            // Fallback text if image fails to load
            doc.setFontSize(10);
            doc.setTextColor(150);
            doc.text("Please replace 'YOUR_HEADER_IMAGE_URL_HERE' in pdf-generator.ts", pageWidth / 2, 40, { align: 'center' });
        }
    } catch (error) {
        console.error("Error adding header image to PDF:", error);
    }
};

const addFooter = async (doc: jsPDFWithAutoTable, fontName: string) => {
    const pageCount = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    const footerHeight = 22; // Adjust this value based on your footer image aspect ratio
    const footerY = pageHeight - footerHeight;

    try {
        const footerImageBase64 = await fetchImageAsBase64(footerImageUrl);
        if (footerImageBase64) {
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.addImage(footerImageBase64, 'PNG', 0, footerY, pageWidth, footerHeight);
            }
        } else {
             // Fallback text if image fails to load
             for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(10);
                doc.setTextColor(150);
                doc.text("Please replace 'YOUR_FOOTER_IMAGE_URL_HERE' in pdf-generator.ts", pageWidth / 2, pageHeight - 15, { align: 'center' });
            }
        }
    } catch (error) {
        console.error("Error adding footer image to PDF:", error);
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
