
class CalendarService {
  static async syncWithGoogleCalendar(tasks) {
    // Google Calendar API integration
    const events = tasks.map(task => ({
      summary: task.title,
      description: task.description,
      start: {
        dateTime: task.due_date,
        timeZone: 'America/New_York'
      },
      end: {
        dateTime: new Date(new Date(task.due_date).getTime() + 60*60*1000), // +1 hour
        timeZone: 'America/New_York'
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 },
          { method: 'popup', minutes: 30 }
        ]
      }
    }));

    return events;
  }

  static generateICSFile(tasks) {
    let icsContent = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//BroBoard//EN\n';
    
    tasks.forEach(task => {
      icsContent += 'BEGIN:VEVENT\n';
      icsContent += `UID:${task.id}@broboard.com\n`;
      icsContent += `SUMMARY:${task.title}\n`;
      icsContent += `DESCRIPTION:${task.description}\n`;
      icsContent += `DTSTART:${this.formatDate(task.due_date)}\n`;
      icsContent += 'END:VEVENT\n';
    });

    icsContent += 'END:VCALENDAR';
    return icsContent;
  }
}

export default CalendarService;
