import { LeetCodeSubmission } from '../models/submission.model';
import { LanguageUtils } from './language.util';
import { DateUtils } from './date.util';
import { CONSTANTS } from './constants';

export const ParserUtils = {
  generateFileHeader(submission: LeetCodeSubmission): string {
    const langExt = LanguageUtils.getFileExtension(submission.language);
    
    // Use appropriate comment syntax based on language
    const isHtmlOrXml = ['html', 'xml'].includes(langExt);
    const isPythonOrRuby = ['py', 'rb'].includes(langExt);
    
    let commentStart = '/*';
    let commentEnd = '*/';
    let linePrefix = '';
    
    if (isHtmlOrXml) {
      commentStart = '<!--';
      commentEnd = '-->';
    } else if (isPythonOrRuby) {
      commentStart = '\"\"\"';
      commentEnd = '\"\"\"';
    } else if (['sh', 'bash'].includes(langExt)) {
      commentStart = '# ==========================================';
      commentEnd = '# ==========================================';
      linePrefix = '# ';
    }
    
    const formattedDate = DateUtils.formatDate(submission.timestamp);
    const problemUrl = `${CONSTANTS.LEETCODE_BASE_URL}/problems/${submission.problemSlug}/`;

    return `${commentStart}
${linePrefix}Problem: ${submission.problemTitle}
${linePrefix}Difficulty: ${submission.difficulty}
${linePrefix}Language: ${LanguageUtils.normalizeLanguageName(submission.language)}
${linePrefix}Runtime: ${submission.runtime}
${linePrefix}Memory: ${submission.memory}
${linePrefix}Date: ${formattedDate}
${linePrefix}LeetCode URL: ${problemUrl}
${commentEnd}

`;
  },

  generateFileName(submission: LeetCodeSubmission): string {
    const ext = LanguageUtils.getFileExtension(submission.language);
    return `${submission.problemSlug}.${ext}`;
  },

  generateFilePath(submission: LeetCodeSubmission): string {
    const dir = LanguageUtils.getLanguageDirectory(submission.language);
    const difficulty = submission.difficulty;
    const fileName = this.generateFileName(submission);
    
    return `${dir}/${difficulty}/${fileName}`;
  },

  parseProblemSlugFromUrl(url: string): string {
    const match = url.match(/\/problems\/([^/]+)/);
    return match ? match[1] : '';
  }
};
