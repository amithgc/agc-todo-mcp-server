export class DateUtils {
  static getCurrentDate(): string {
    return new Date().toISOString();
  }

  static getCurrentDateOnly(): string {
    return new Date().toISOString().split('T')[0];
  }

  static getTomorrowDate(): string {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  }

  static parseRelativeDate(input: string): string {
    const today = new Date();
    const lowerInput = input.toLowerCase();

    if (lowerInput.includes('today')) {
      return today.toISOString().split('T')[0];
    }
    
    if (lowerInput.includes('tomorrow') || lowerInput.includes('tomoro')) {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      return tomorrow.toISOString().split('T')[0];
    }

    if (lowerInput.includes('yesterday')) {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      return yesterday.toISOString().split('T')[0];
    }

    // Try to parse date patterns like "12th Sep", "Sep 12", etc.
    const dateRegex = /(\d{1,2})(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
    const match = input.match(dateRegex);
    
    if (match) {
      const day = parseInt(match[1]);
      const month = this.getMonthNumber(match[3]);
      const year = today.getFullYear();
      
      const parsedDate = new Date(year, month, day);
      return parsedDate.toISOString().split('T')[0];
    }

    // If no pattern matches, try to parse as ISO date
    try {
      const parsedDate = new Date(input);
      if (!isNaN(parsedDate.getTime())) {
        return parsedDate.toISOString().split('T')[0];
      }
    } catch {
      // Fall back to today if parsing fails
    }

    return today.toISOString().split('T')[0];
  }

  static getDateRange(input: string): { from: string; to: string } {
    const today = this.getCurrentDateOnly();
    const tomorrow = this.getTomorrowDate();

    if (input.toLowerCase().includes('today')) {
      return { from: today, to: today };
    }

    if (input.toLowerCase().includes('tomorrow')) {
      return { from: tomorrow, to: tomorrow };
    }

    if (input.toLowerCase().includes('today and tomorrow')) {
      return { from: today, to: tomorrow };
    }

    return { from: today, to: today };
  }

  private static getMonthNumber(monthName: string): number {
    const months = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    };
    return months[monthName.toLowerCase() as keyof typeof months] || 0;
  }

  static formatDate(isoString: string): string {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}