
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, differenceInMinutes } from 'date-fns';
import type { Meeting, Person } from './types';
import { phetsarathOTBase64 } from '@/lib/fonts/phetsarath-OT';

// Extend jsPDF with autoTable
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

const headerImageUrl = 'https://res.cloudinary.com/dde9imf5w/image/upload/v1769306558/e0d2df96-1e52-46bd-b03f-43458a257a70.png';
const footerImageUrl = 'https://res.cloudinary.com/dde9imf5w/image/upload/v1769307570/e7326686-33a0-4e27-97df-2ee561960adc.png'; // Please replace with your footer image URL

const meetingTypeTranslations: { [key: string]: string } = {
  "Chairman Committee": "ຄະນະປະທານ",
  "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
  "Director Committee": "ຄະນະຜູ້ອໍານວຍການ",
  "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
};

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || url.startsWith('YOUR_')) {
        console.error("Invalid image URL provided:", url);
        return null;
    }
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

const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const getNames = (people: Person | Person[] | undefined): string => {
    if (!people) return '';
    if (Array.isArray(people)) return people.map(p => p.name).join('\n');
    if (typeof people === 'object' && 'name' in people) return (people as Person).name;
    return '';
};

const getCoordinatorNames = (coordinator: Person | Person[] | undefined): string => {
    if (!coordinator) return '';
    if (Array.isArray(coordinator)) return coordinator.map(p => p.name).join('\n');
    if (typeof coordinator === 'object' && 'name' in coordinator) return (coordinator as Person).name;
    return '';
};

export const generatePdf = async (meetings: Meeting[]) => {
    const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
    }) as jsPDFWithAutoTable;

    let fontName = 'Helvetica';
    const uniformFontSize = 13;

    try {
      if (phetsarathOTBase64 && phetsarathOTBase64.trim() !== '') {
        const base64String = phetsarathOTBase64.split(',')[1] || phetsarathOTBase64;
        doc.addFileToVFS('Phetsarath-OT.ttf', base64String);
        doc.addFont('Phetsarath-OT.ttf', 'Phetsarath-OT', 'normal');
        fontName = 'Phetsarath-OT';
      }
    } catch (e) {
      console.error("Failed to load custom Lao font. Falling back to default. Error:", e);
    }
    
    doc.setFont(fontName);
    
    const headerImageBase64 = await fetchImageAsBase64(headerImageUrl);
    const footerImageBase64 = await fetchImageAsBase64(footerImageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    
    let headerHeight = 0;
    if (headerImageBase64) {
        try {
            const imgWidth = pageWidth - margin * 2;
            const imgProps = doc.getImageProperties(headerImageBase64);
            headerHeight = (imgProps.height * imgWidth) / imgProps.width;
        } catch(e) {
            console.error("Error calculating header image height:", e);
            headerHeight = 30; // fallback
        }
    }

    let footerHeight = 0;
    if (footerImageBase64) {
        try {
            const imgWidth = pageWidth - margin * 2;
            const imgProps = doc.getImageProperties(footerImageBase64);
            footerHeight = (imgProps.height * imgWidth) / imgProps.width;
        } catch(e) {
            console.error("Error calculating footer image height", e);
            footerHeight = 10;
        }
    }
    
    const addHeaderAndFooter = (data: any) => {
        // Footer
        if (footerImageBase64) {
             try {
                const imgWidth = pageWidth - margin * 2;
                const imgHeight = (doc.getImageProperties(footerImageBase64).height * imgWidth) / doc.getImageProperties(footerImageBase64).width;
                const imgY = pageHeight - imgHeight - 2;
                doc.addImage(footerImageBase64, 'PNG', margin, imgY, imgWidth, imgHeight);
             } catch (e) {
                 console.error("Error adding footer image:", e);
             }
        }
    };
    
    let currentY = 5;

    // Draw header on page 1
    if (headerImageBase64) {
        try {
            const imgWidth = pageWidth - margin * 2;
            doc.addImage(headerImageBase64, 'PNG', margin, currentY, imgWidth, headerHeight);
            currentY += headerHeight + 5;
        } catch (e) {
            console.error("Error adding header image:", e);
            currentY += 5; // Add some space even if image fails
        }
    }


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
    
    doc.setFont(fontName, 'normal');
    
    doc.setFontSize(14);
    const title1 = 'ວາລະກອງປະຊຸມ ແລະ ແຜນວຽກຂອງ';
    const title1Width = doc.getTextWidth(title1);
    doc.text(title1, pageWidth / 2, currentY, { align: 'center' });
    doc.line(pageWidth / 2 - title1Width / 2, currentY + 1, pageWidth / 2 + title1Width / 2, currentY + 1);
    currentY += 7;
    
    const title2 = 'ຄະນະຜູ້ອໍານວຍການ ແລະ ຄະນະຝ່າຍ';
    const title2Width = doc.getTextWidth(title2);
    doc.text(title2, pageWidth / 2, currentY, { align: 'center' });
    doc.line(pageWidth / 2 - title2Width / 2, currentY + 1, pageWidth / 2 + title2Width / 2, currentY + 1);
    currentY += 7;
    
    const dateText = `ວັນທີ ${format(meetingDate, 'dd/MM/yyyy')}`;
    const dateTextWidth = doc.getTextWidth(dateText);
    doc.text(dateText, pageWidth / 2, currentY, { align: 'center' });
    doc.line(pageWidth / 2 - dateTextWidth / 2, currentY + 1, pageWidth / 2 + dateTextWidth / 2, currentY + 1);
    currentY += 10;

    doc.setFontSize(uniformFontSize);
    const introText = "ຂ້າພະເຈົ້າ ໃນນາມ ຝ່າຍຫ້ອງການ-ບໍລິຫານ ປະຈໍາສໍານັກງານໃຫຍ່ ບໍລິສັດ ຈະເລີນເຊກອງ ພະລັງງານ ຈໍາກັດ, ຂໍແຈ້ງວາລະກອງປະຊຸມ ແລະ ແຜນວຽກ ດັ່ງນີ";
    doc.text(introText, pageWidth / 2, currentY, { align: 'center' });
    currentY += 10;
    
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
            
            const groupTitle = `${romanNumerals[groupIndex] || ''}. ${meetingTypeTranslations[type] || type}`;
            
            const MIN_TABLE_SPACE = 40;
            if (currentY + MIN_TABLE_SPACE > pageHeight - footerHeight) {
                doc.addPage();
                currentY = margin;
                 if (headerImageBase64) {
                    try {
                        const imgWidth = pageWidth - margin * 2;
                        doc.addImage(headerImageBase64, 'PNG', margin, 5, imgWidth, headerHeight);
                    } catch (e) {
                        console.error("Error adding header image to new page:", e);
                    }
                }
                currentY = headerHeight + 10;
            }

            doc.setFontSize(14);
            const groupTitleWidth = doc.getTextWidth(groupTitle);
            doc.text(groupTitle, margin, currentY);
            doc.line(margin, currentY + 1, margin + groupTitleWidth, currentY + 1);

            currentY += 7;

            autoTable(doc, {
                startY: currentY,
                head: [['ລຳດັບ', 'ເວລາ', 'ກຳນົດເວລາ', 'ບົດລາຍງານ', 'ຜູ້ເຂົ້າຮ່ວມ', 'ຜູ້ຮັບຜິດຊອບ/\nນຳສະເໜີ', 'ສະຖານທີ່/\nຫ້ອງປະຊຸມ', 'ຮັບຜິດຊອບ/\nປະສານງານ']],
                body: tableData,
                theme: 'grid',
                didDrawPage: addHeaderAndFooter,
                showHead: 'firstPage',
                margin: { top: margin, right: margin, bottom: footerHeight + 5, left: margin },
                didParseCell: (data) => {
                    doc.setFont(fontName, 'normal');
                },
                didDrawCell: (data) => {
                    doc.setFont(fontName, 'normal');
                },
                styles: {
                    font: fontName,
                    fontSize: uniformFontSize,
                    cellPadding: 4,
                    lineWidth: 0.1,
                    lineColor: [0, 0, 0],
                    valign: 'top',
                },
                headStyles: {
                    fillColor: [224, 224, 224],
                    textColor: 0,
                    fontStyle: 'normal',
                    font: fontName,
                    halign: 'center',
                    valign: 'middle',
                    fontSize: uniformFontSize,
                },
                columnStyles: {
                    0: { cellWidth: 20, halign: 'center' },
                    1: { cellWidth: 30, halign: 'center' },
                    2: { cellWidth: 25, halign: 'center' },
                    3: { cellWidth: 50 },
                    4: { cellWidth: 40 },
                    5: { cellWidth: 30, halign: 'center' },
                    6: { cellWidth: 25, halign: 'center' },
                    7: { cellWidth: 25, halign: 'center' },
                },
            });
            
            currentY = (doc as any).lastAutoTable.finalY + 10;
            groupIndex++;
        }
    }
    
    doc.save(`meetings-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};
