
import { format, differenceInMinutes } from 'date-fns';
import type { Meeting, Person } from './types';

const getNames = (people: Person | Person[] | undefined): string => {
    if (!people) return '';
    // Use newline to separate names within a cell for better readability in Excel
    if (Array.isArray(people)) return people.map(p => p.name).join('\n');
    if (typeof people === 'object' && 'name' in people) {
      return (people as Person).name;
    }
    return '';
};

// Helper function to escape CSV fields
const escapeCsvField = (field: string | number | undefined): string => {
    if (field === undefined || field === null) {
        return '""';
    }
    const stringField = String(field);
    // If the field contains a comma, a double quote, or a newline, wrap it in double quotes.
    // Also, double up any existing double quotes.
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
        return `"${stringField.replace(/"/g, '""')}"`;
    }
    // Even if no special characters, wrapping in quotes is safer.
    return `"${stringField}"`;
};

export const generateExcel = (meetings: Meeting[]): void => {
    const headers = [
        'ລຳດັບ', // No.
        'ເວລາ', // Time
        'ກຳນົດເວລາ', // Duration
        'ບົດລາຍງານ', // Description
        'ຜູ້ເຂົ້າຮ່ວມ', // Attendees
        'ຜູ້ຮັບຜິດຊອບ/ນຳສະເໜີ', // Presenter
        'ສະຖານທີ່/ຫ້ອງປະຊຸມ', // Location
        'ຮັບຜິດຊອບ/ປະສານງານ' // Coordinator
    ];

    const committeeOrder = [
        "Chairman Committee",
        "Vice Chairman Committee",
        "Director Committee",
        "Department and Section Committee"
    ];

    const meetingTypeTranslations: { [key: string]: string } = {
      "Chairman Committee": "ຄະນະປະທານ",
      "Vice Chairman Committee": "ຄະນະຮອງປະທານ",
      "Director Committee": "ຄະນະຜູ້ອໍານວຍການ",
      "Department and Section Committee": "ຄະນະຝ່າຍ ແລະ ຂະແໜງ",
    };

    const romanNumerals = ["I", "II", "III", "IV", "V"];

    const groupedMeetings = meetings.reduce((acc, meeting) => {
        const type = meeting.title || 'Uncategorized';
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(meeting);
        return acc;
    }, {} as Record<string, Meeting[]>);

    let csvContent = '\uFEFF'; // BOM for UTF-8 in Excel

    let groupIndex = 0;
    for (const type of committeeOrder) {
        if (groupedMeetings[type]) {
            const meetingsForType = groupedMeetings[type];
            
            const groupTitle = `${romanNumerals[groupIndex] || ''}. ${meetingTypeTranslations[type] || type}`;
            csvContent += `"${groupTitle}"\r\n`;

            csvContent += headers.map(escapeCsvField).join(',') + '\r\n';

            meetingsForType.forEach((meeting, index) => {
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
                const coordinatorNames = getNames(meeting.coordinator);
                
                const row = [
                    index + 1,
                    `${format(new Date(meeting.startTime), 'HH:mm')}-${format(new Date(meeting.endTime), 'HH:mm')}`,
                    durationText,
                    meeting.description || '',
                    attendees,
                    presenterNames,
                    meeting.isOnlineMeeting ? 'Microsoft Teams' : `${meeting.room.name}${meeting.room.location ? ` (${meeting.room.location})` : ''}`,
                    coordinatorNames,
                ];

                csvContent += row.map(escapeCsvField).join(',') + '\r\n';
            });
            
            csvContent += '\r\n';
            groupIndex++;
        }
    }


    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `meetings-${format(new Date(), 'yyyy-MM-dd')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};
