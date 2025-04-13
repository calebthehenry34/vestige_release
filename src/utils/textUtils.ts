export const titleCase = (str: string): string => {
  return str.split(' ')
    .map(word => {
      if (!word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

export const extractFormattingFromHTML = (html: string) => {
  const formatting = [];
  let plainText = html.replace(/<[^>]*>/g, '');
  let currentIndex = 0;

  // Find bold text
  const boldRegex = /<strong>(.*?)<\/strong>/g;
  let boldMatch;
  while ((boldMatch = boldRegex.exec(html)) !== null) {
    const text = boldMatch[1].replace(/<[^>]*>/g, '');
    const start = plainText.indexOf(text, currentIndex);
    if (start !== -1) {
      formatting.push({
        type: 'bold',
        start,
        end: start + text.length
      });
      currentIndex = start + text.length;
    }
  }

  // Find italic text
  const italicRegex = /<em>(.*?)<\/em>/g;
  let italicMatch;
  currentIndex = 0;
  while ((italicMatch = italicRegex.exec(html)) !== null) {
    const text = italicMatch[1].replace(/<[^>]*>/g, '');
    const start = plainText.indexOf(text, currentIndex);
    if (start !== -1) {
      formatting.push({
        type: 'italic',
        start,
        end: start + text.length
      });
      currentIndex = start + text.length;
    }
  }

  // Find underlined text
  const underlineRegex = /<u>(.*?)<\/u>/g;
  let underlineMatch;
  currentIndex = 0;
  while ((underlineMatch = underlineRegex.exec(html)) !== null) {
    const text = underlineMatch[1].replace(/<[^>]*>/g, '');
    const start = plainText.indexOf(text, currentIndex);
    if (start !== -1) {
      formatting.push({
        type: 'underline',
        start,
        end: start + text.length
      });
      currentIndex = start + text.length;
    }
  }

  // Find links
  const linkRegex = /<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g;
  let linkMatch;
  currentIndex = 0;
  while ((linkMatch = linkRegex.exec(html)) !== null) {
    const url = linkMatch[1];
    const text = linkMatch[2].replace(/<[^>]*>/g, '');
    const start = plainText.indexOf(text, currentIndex);
    if (start !== -1) {
      formatting.push({
        type: 'link',
        start,
        end: start + text.length,
        url
      });
      currentIndex = start + text.length;
    }
  }

  return {
    text: plainText,
    formatting
  };
};
