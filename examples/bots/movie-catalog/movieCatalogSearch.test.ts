import { describe, expect, it } from 'vitest';
import { getLocalizedMovie, getMovieCatalogFaqEntryText, getMovieCatalogHelpText, getMovieCatalogTextTranslationCount, getMovieCatalogTextTranslationKeys, resolveMovieGenre, searchMovies } from './index';
import { getMovieCatalogGenreLabel, getMovieCatalogFaqLanguages, MOVIE_CATALOG_GENRE_IDS } from './faqTranslations';

describe('Movie Catalog localized search', () => {
  it('finds movies by their translated titles and keeps original-title search', () => {
    expect(searchMovies('Побег из Шоушенка', 'ru').map(movie => movie.id)).toContain('1');
    expect(searchMovies('The Shawshank Redemption', 'ru').map(movie => movie.id)).toContain('1');
  });

  it('normalizes regional language tags before looking up movie translations', () => {
    expect(searchMovies('Побег из Шоушенка', 'ru-RU').map(movie => movie.id)).toContain('1');
  });

  it('searches translated genre labels and resolves localized genre input', () => {
    expect(searchMovies('Боевик', 'ru').map(movie => movie.id)).toContain('8');
    expect(resolveMovieGenre('Боевик', 'ru')).toBe('Action');
    expect(resolveMovieGenre('Action', 'ru')).toBe('Action');
  });
});

describe('Movie Catalog translated copy quality', () => {
  const getCopy = (id: number, language: string) => getLocalizedMovie({
    id: String(id),
    title: 'Fallback title',
    description: 'Fallback description',
    genre: [],
  }, language);

  it('provides translated titles and descriptions for all 15 films in all 19 non-English locales', () => {
    const languages = [
      'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr',
      'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi',
    ];
    for (const language of languages) {
      for (let id = 1; id <= 15; id += 1) {
        const movie = getCopy(id, language);
        expect(movie.title, `movie ${id} title in ${language}`).not.toBe('Fallback title');
        expect(movie.description, `movie ${id} description in ${language}`).not.toBe('Fallback description');
        expect(movie.title.trim()).not.toBe('');
        expect(movie.description.trim()).not.toBe('');
      }
    }
  });

  it('does not contain mixed Chinese characters or unrelated Thai words in translated cards', () => {
    for (let id = 1; id <= 15; id += 1) {
      const thai = getCopy(id, 'th');
      expect(`${thai.title} ${thai.description} ${thai.genre.join(' ')}`).not.toMatch(/[\u4e00-\u9fff]|หนังโป๊/);
    }
  });

  it('keeps Hindi card copy free of Chinese-character contamination', () => {
    for (let id = 1; id <= 15; id += 1) {
      const hindi = getCopy(id, 'hi');
      expect(`${hindi.title} ${hindi.description} ${hindi.genre.join(' ')}`).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it('keeps Vietnamese and Arabic card copy free of Chinese-character contamination', () => {
    for (let id = 1; id <= 15; id += 1) {
      const vietnamese = getCopy(id, 'vi');
      const arabic = getCopy(id, 'ar');
      expect(`${vietnamese.title} ${vietnamese.description} ${vietnamese.genre.join(' ')}`).not.toMatch(/[\u4e00-\u9fff]/);
      expect(`${arabic.title} ${arabic.description} ${arabic.genre.join(' ')}`).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it('keeps previously corrupted movie translations corrected', () => {
    expect(getCopy(1, 'uk').title).toBe('Втеча з Шоушенка');
    expect(getCopy(1, 'uk').description).not.toContain('підружуваються');
    expect(getCopy(1, 'th').title).not.toContain('ความรุนแรง');
    expect(getCopy(2, 'id').description).toContain('Patriark yang menua');
    expect(getCopy(2, 'id').description).not.toContain('Patriarcha tua');
    expect(getCopy(3, 'uk').description).toContain('суспільного надбання');
    expect(getCopy(4, 'id').description).toContain('mencegah');
    expect(getCopy(5, 'uk').description).toContain('єврейський перукар');
    expect(getCopy(5, 'uk').description).not.toContain('жид');
    expect(getCopy(5, 'pl').title).toBe('Wielki dyktator');
    expect(getCopy(5, 'sv').title).toBe('Den store diktatorn');
    expect(getCopy(6, 'uk').description).toContain('суспільного надбання');
    expect(getCopy(6, 'uk').description).not.toContain('публічний домен');
    expect(getCopy(7, 'sv').description).not.toContain('Tystfilmskräsck');
    expect(getCopy(8, 'sv').description).not.toContain('inborgarr');
    expect(getCopy(9, 'uk').title).toBe('Safety Last!');
    expect(getCopy(10, 'zh').title).not.toBe('淘金记');
    expect(getCopy(11, 'es').description).toContain('proyeccionista');
    expect(getCopy(12, 'pl').description).not.toContain('jecha');
    expect(getCopy(13, 'id').description).toContain('gelandangan');
    expect(getCopy(14, 'pl').description).toContain('niewidomej sprzedawczyni');
    expect(getCopy(15, 'pl').title).toBe('Kacza zupa');
    expect(getCopy(15, 'vi').title).toBe('Duck Soup');
    expect(getCopy(2, 'nl').title).toBe('De peetvader');
    expect(getCopy(14, 'it').title).toBe('Luci della città');
  });

  it('keeps Turkish movie copy free of Cyrillic fragments and uses the correct Vietnamese drama genre', () => {
    for (let id = 1; id <= 15; id += 1) {
      const turkish = getCopy(id, 'tr');
      expect(`${turkish.title} ${turkish.description} ${turkish.genre.join(' ')}`).not.toMatch(/[\u0400-\u04ff]/);
    }
    expect(getCopy(6, 'vi').genre).toEqual(['Khoa học viễn tưởng', 'Chính kịch']);
    expect(getCopy(10, 'vi').genre).toEqual(['Hài hước', 'Chính kịch', 'Gia đình']);
  });
});

describe('Movie Catalog help localization', () => {
  it('does not advertise unsupported inline search', () => {
    const english = getMovieCatalogHelpText('en');
    expect(english).toContain('/search [title]');
    expect(english).not.toContain('@moviecatalog_bot');
    expect(english).not.toContain('Inline mode');
  });

  it('keeps Thai and Hindi help text in their own writing systems', () => {
    const thai = getMovieCatalogHelpText('th');
    const hindi = getMovieCatalogHelpText('hi');
    expect(thai).not.toMatch(/[\u4e00-\u9fff]/);
    expect(thai).toContain('ถูกกฎหมาย');
    expect(hindi).not.toContain('。');
    expect(hindi).toContain('।');
  });

  it('normalizes regional language tags for help copy', () => {
    expect(getMovieCatalogHelpText('th-TH')).toBe(getMovieCatalogHelpText('th'));
    expect(getMovieCatalogHelpText('hi-IN')).toBe(getMovieCatalogHelpText('hi'));
  });
  it('keeps help placeholders printable and does not promote inline search in every locale', () => {
    for (const language of getMovieCatalogFaqLanguages()) {
      const help = getMovieCatalogHelpText(language);
      expect(help).not.toContain('/search <');
      expect(help).not.toContain('@moviecatalog_bot');
    }
  });

});

describe('Movie Catalog shared genre labels', () => {
  it('uses the canonical localized genre dictionary for every genre and locale', () => {
    const sampleMovie = {
      id: '2',
      title: 'Sample',
      description: 'Sample description',
      genre: [...MOVIE_CATALOG_GENRE_IDS],
    };

    for (const language of getMovieCatalogFaqLanguages()) {
      expect(getLocalizedMovie(sampleMovie, language).genre)
        .toEqual(MOVIE_CATALOG_GENRE_IDS.map(genre => getMovieCatalogGenreLabel(genre, language)));
    }
  });

  it('finds movies using the same translated genre names shown in the catalog', () => {
    expect(searchMovies('Crimine', 'it').map(movie => movie.id)).toContain('2');
    expect(searchMovies('Suspense', 'es').map(movie => movie.id)).toContain('3');
    expect(searchMovies('Kriminal', 'sv').map(movie => movie.id)).toContain('2');
  });
});

describe('Movie Catalog English FAQ fallback', () => {
  it('does not advertise unsupported inline search when English FAQ falls back to source copy', () => {
    const question = getMovieCatalogFaqEntryText(10, 'q', 'en');
    const answer = getMovieCatalogFaqEntryText(10, 'a', 'en');
    expect(question).toBe('Does Movie Catalog support inline search?');
    expect(answer).toContain('not supported');
    expect(answer).toContain('/search [title]');
    expect(answer).not.toContain('@moviecatalog_bot');
  });
});

describe('Movie Catalog storage privacy FAQ', () => {
  it('accurately explains local storage and the lack of bot-level encryption in every locale', () => {
    const expectedPhrases: Record<string, string> = {
      ru: 'Сам бот не шифрует',
      uk: 'Сам бот не шифрує',
      de: 'Der Bot verschlüsselt diese Daten nicht',
      es: 'El bot no cifra estos datos',
      tr: 'Bot bu verileri şifrelemez',
      id: 'Bot tidak mengenkripsi',
      vi: 'Bot không mã hóa',
      ar: 'لا يقوم الروبوت بتشفير',
      th: 'บอตไม่ได้เข้ารหัส',
      fr: 'Le bot ne chiffre pas ces données',
      pt: 'O bot não criptografa',
      it: 'Il bot non cripta questi dati',
      pl: 'Bot nie szyfruje tych danych',
      nl: 'De bot versleutelt deze gegevens niet',
      sv: 'Boten krypterar inte dessa uppgifter',
      zh: '机器人不会加密这些数据',
      ja: 'ボットはこれらのデータを暗号化しません',
      ko: '봇은 이 데이터를 암호화하지 않습니다',
      hi: 'बॉट इस डेटा को एन्क्रिप्ट नहीं करता',
    };

    expect(getMovieCatalogFaqEntryText(14, 'a', 'en'))
      .toContain('The bot does not encrypt this data.');
    expect(getMovieCatalogFaqEntryText(14, 'a', 'en'))
      .toContain('Clearing app or browser storage may remove it');

    for (const [language, expectedPhrase] of Object.entries(expectedPhrases)) {
      const answer = getMovieCatalogFaqEntryText(14, 'a', language);
      expect(answer, `privacy FAQ for ${language}`).toContain(expectedPhrase);
      expect(answer).toMatch(/app|storage|local|хранилище|сховище|almacen|speicher|memori|penyimpanan|yerel|depolama|bộ nhớ|التخزين|พื้นที่จัดเก็บ|stockage|armazenamento|memoria|pamięć|opslag|lagring|存储|ストレージ|저장소|स्टोरेज/i);
    }
  });

describe('Movie Catalog bot copy coverage', () => {
  it('provides every static bot-copy key in all 20 supported locales', () => {
    const languages = [
      'en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th',
      'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi',
    ];
    const keys = getMovieCatalogTextTranslationKeys();
    expect(keys.length).toBe(25);
    for (const language of languages) {
      expect(getMovieCatalogTextTranslationCount(language)).toBe(keys.length);
      expect(getMovieCatalogTextTranslationCount(`${language}-REGION`)).toBe(keys.length);
    }
  });
});

});
