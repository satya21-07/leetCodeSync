const LANGUAGE_MAP: Record<string, { ext: string; dir: string }> = {
  cpp: { ext: 'cpp', dir: 'Cpp' },
  java: { ext: 'java', dir: 'Java' },
  python: { ext: 'py', dir: 'Python' },
  python3: { ext: 'py', dir: 'Python3' },
  c: { ext: 'c', dir: 'C' },
  csharp: { ext: 'cs', dir: 'CSharp' },
  javascript: { ext: 'js', dir: 'JavaScript' },
  typescript: { ext: 'ts', dir: 'TypeScript' },
  ruby: { ext: 'rb', dir: 'Ruby' },
  swift: { ext: 'swift', dir: 'Swift' },
  go: { ext: 'go', dir: 'Go' },
  scala: { ext: 'scala', dir: 'Scala' },
  kotlin: { ext: 'kt', dir: 'Kotlin' },
  rust: { ext: 'rs', dir: 'Rust' },
  php: { ext: 'php', dir: 'PHP' },
  racket: { ext: 'rkt', dir: 'Racket' },
  erlang: { ext: 'erl', dir: 'Erlang' },
  elixir: { ext: 'ex', dir: 'Elixir' },
  dart: { ext: 'dart', dir: 'Dart' },
  mysql: { ext: 'sql', dir: 'MySQL' },
  mssql: { ext: 'sql', dir: 'MS_SQL_Server' },
  oraclesql: { ext: 'sql', dir: 'Oracle' },
  postgresql: { ext: 'sql', dir: 'PostgreSQL' },
  bash: { ext: 'sh', dir: 'Bash' },
};

export const LanguageUtils = {
  getFileExtension(language: string): string {
    const langKey = language.toLowerCase();
    return LANGUAGE_MAP[langKey]?.ext || 'txt';
  },

  getLanguageDirectory(language: string): string {
    const langKey = language.toLowerCase();
    return LANGUAGE_MAP[langKey]?.dir || 'Unknown';
  },

  normalizeLanguageName(language: string): string {
    const langKey = language.toLowerCase();
    return LANGUAGE_MAP[langKey]?.dir || language;
  },
};
