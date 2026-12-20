import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, Check, ChevronRight, Clock3, ExternalLink, Film, LoaderCircle, Search, Send, Star, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../lib/ui/appearance';
import { getApiBase } from '../lib/premium';

type Category = 'trending' | 'popular' | 'top_rated' | 'upcoming';
interface Genre { id: number; name: string }
export interface Movie {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  genres: string[];
  genreIds: number[];
  rating: number;
  voteCount: number;
  description: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  runtime?: number | null;
  director?: string;
  cast?: string[];
}
interface TmdbMovie {
  id: number; title?: string; original_title?: string; release_date?: string;
  genre_ids?: number[]; genres?: Genre[]; vote_average?: number; vote_count?: number;
  overview?: string; poster_path?: string | null; backdrop_path?: string | null;
  runtime?: number | null; credits?: { crew?: Array<{ job: string; name: string }>; cast?: Array<{ name: string }> };
}
const LIST_KEY = 'nova.movies.watchlist.v2';
const HISTORY_KEY = 'nova.movies.history.v2';
const CACHE_KEY = 'nova.movies.cache.v2';
const LANGS: Record<string, string> = { ru: 'ru-RU', en: 'en-US', uk: 'uk-UA', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', hi: 'hi-IN', id: 'id-ID', it: 'it-IT', ja: 'ja-JP', ko: 'ko-KR', nl: 'nl-NL', pl: 'pl-PL', pt: 'pt-PT', sv: 'sv-SE', th: 'th-TH', tr: 'tr-TR', vi: 'vi-VN', zh: 'zh-CN', ar: 'ar-SA' };

function readIds(key: string): string[] {
  try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []; }
  catch { return []; }
}
function readMovieCache(): Movie[] {
  try { const value = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]'); return Array.isArray(value) ? value.filter((item) => item && typeof item.id === 'string') as Movie[] : []; }
  catch { return []; }
}
function formatVoteCount(count: number, locale: string): string {
  if (!Number.isFinite(count) || count <= 0) return '0';
  try {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(count);
  } catch {
    return Math.round(count).toLocaleString();
  }
}

function toMovie(raw: TmdbMovie): Movie {
  const genres = Array.isArray(raw.genres) ? raw.genres.map((g) => g.name) : [];
  return {
    id: String(raw.id), title: raw.title || raw.original_title || 'Untitled',
    originalTitle: raw.original_title || raw.title || '',
    year: Number.parseInt((raw.release_date || '').slice(0, 4), 10) || 0,
    genres, genreIds: Array.isArray(raw.genre_ids) ? raw.genre_ids : (raw.genres || []).map((g) => g.id),
    rating: Number(raw.vote_average || 0), voteCount: Number(raw.vote_count || 0),
    description: raw.overview || '',
    posterUrl: raw.poster_path ? `https://image.tmdb.org/t/p/w500${raw.poster_path}` : null,
    backdropUrl: raw.backdrop_path ? `https://image.tmdb.org/t/p/w1280${raw.backdrop_path}` : null,
    runtime: raw.runtime ?? null,
    director: raw.credits?.crew?.find((person) => person.job === 'Director')?.name,
    cast: raw.credits?.cast?.slice(0, 8).map((person) => person.name),
  };
}
async function catalogFetch<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${getApiBase()}${path}`, { signal, headers: { Accept: 'application/json' } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `HTTP ${response.status}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return payload as T;
}
const copy = {
  ru: { title: 'Кино', subtitle: 'Откройте для себя следующий фильм', forYou: 'Для вас', popular: 'Популярное', top: 'Лучшее', upcoming: 'Скоро', search: 'Название фильма…', watchlist: 'Мой список', history: 'Недавно открывали', empty: 'Ничего не найдено', loading: 'Загружаем каталог…', setup: 'Каталог пока не подключён', setupText: 'На сервере не задан ключ TMDB. Добавьте TMDB_API_READ_ACCESS_TOKEN в секреты сервера.', error: 'Не удалось загрузить каталог', retry: 'Повторить', details: 'О фильме', watch: 'Открыть в Lampa', save: 'В мой список', saved: 'В списке', send: 'Поделиться', votes: 'оценок', director: 'Режиссёр', cast: 'В ролях', tmdb: 'Данные и рейтинги предоставлены TMDB.', attribution: 'Этот продукт использует TMDB API, но не одобрен и не сертифицирован TMDB.', more: 'Показать ещё', noOverview: 'Описание пока отсутствует.', all: 'Все жанры' },
  en: { title: 'Cinema', subtitle: 'Find your next favourite film', forYou: 'For you', popular: 'Popular', top: 'Top rated', upcoming: 'Coming soon', search: 'Movie title…', watchlist: 'My watchlist', history: 'Recently viewed', empty: 'No movies found', loading: 'Loading catalogue…', setup: 'Catalogue is not connected yet', setupText: 'TMDB_API_READ_ACCESS_TOKEN is missing on the server.', error: 'Could not load the catalogue', retry: 'Try again', details: 'Movie details', watch: 'Open in Lampa', save: 'Add to watchlist', saved: 'In watchlist', send: 'Share', votes: 'votes', director: 'Director', cast: 'Cast', tmdb: 'Movie data and ratings by TMDB.', attribution: 'This product uses the TMDB API but is not endorsed or certified by TMDB.', more: 'Load more', noOverview: 'No overview is available yet.', all: 'All genres' },
  uk: { title: 'Кіно', subtitle: 'Знайдіть наступний улюблений фільм', forYou: 'Для вас', popular: 'Популярне', top: 'Найкращі', upcoming: 'Незабаром', search: 'Назва фільму…', watchlist: 'Мій список', history: 'Нещодавно переглянуті', empty: 'Фільмів не знайдено', loading: 'Завантаження каталогу…', setup: 'Каталог ще не підключено', setupText: 'На сервері не задано TMDB_API_READ_ACCESS_TOKEN.', error: 'Не вдалося завантажити каталог', retry: 'Повторити', details: 'Про фільм', watch: 'Відкрити в Lampa', save: 'До мого списку', saved: 'У списку', send: 'Поділитися', votes: 'оцінок', director: 'Режисер', cast: 'У ролях', tmdb: 'Дані та рейтинги надані TMDB.', attribution: 'Цей продукт використовує TMDB API, але не схвалений і не сертифікований TMDB.', more: 'Показати ще', noOverview: 'Опис поки відсутній.', all: 'Усі жанри' },
  de: { title: 'Kino', subtitle: 'Finde deinen nächsten Lieblingsfilm', forYou: 'Für dich', popular: 'Beliebt', top: 'Bestbewertet', upcoming: 'Demnächst', search: 'Filmtitel…', watchlist: 'Merkliste', history: 'Zuletzt angesehen', empty: 'Keine Filme gefunden', loading: 'Katalog wird geladen…', setup: 'Katalog noch nicht verbunden', setupText: 'TMDB_API_READ_ACCESS_TOKEN fehlt auf dem Server.', error: 'Katalog konnte nicht geladen werden', retry: 'Erneut versuchen', details: 'Filmdetails', watch: 'In Lampa öffnen', save: 'Zur Merkliste', saved: 'Gespeichert', send: 'Teilen', votes: 'Stimmen', director: 'Regie', cast: 'Besetzung', tmdb: 'Filmdaten und Bewertungen von TMDB.', attribution: 'Dieses Produkt verwendet die TMDB-API, wird aber nicht von TMDB unterstützt oder zertifiziert.', more: 'Mehr laden', noOverview: 'Noch keine Beschreibung verfügbar.', all: 'Alle Genres' },
  es: { title: 'Cine', subtitle: 'Encuentra tu próxima película favorita', forYou: 'Para ti', popular: 'Popular', top: 'Mejor valoradas', upcoming: 'Próximamente', search: 'Título de película…', watchlist: 'Mi lista', history: 'Vistos recientemente', empty: 'No se encontraron películas', loading: 'Cargando catálogo…', setup: 'El catálogo aún no está conectado', setupText: 'Falta TMDB_API_READ_ACCESS_TOKEN en el servidor.', error: 'No se pudo cargar el catálogo', retry: 'Reintentar', details: 'Detalles de la película', watch: 'Abrir en Lampa', save: 'Añadir a mi lista', saved: 'En mi lista', send: 'Compartir', votes: 'votos', director: 'Director', cast: 'Reparto', tmdb: 'Datos y valoraciones de películas proporcionados por TMDB.', attribution: 'Este producto utiliza la API de TMDB, pero TMDB no lo respalda ni certifica.', more: 'Cargar más', noOverview: 'Aún no hay descripción.', all: 'Todos los géneros' },
  fr: { title: 'Cinéma', subtitle: 'Trouvez votre prochain film préféré', forYou: 'Pour vous', popular: 'Populaires', top: 'Les mieux notés', upcoming: 'À venir', search: 'Titre du film…', watchlist: 'Ma liste', history: 'Récemment consultés', empty: 'Aucun film trouvé', loading: 'Chargement du catalogue…', setup: 'Catalogue non connecté', setupText: 'TMDB_API_READ_ACCESS_TOKEN est absent du serveur.', error: 'Impossible de charger le catalogue', retry: 'Réessayer', details: 'Détails du film', watch: 'Ouvrir dans Lampa', save: 'Ajouter à ma liste', saved: 'Dans ma liste', send: 'Partager', votes: 'votes', director: 'Réalisation', cast: 'Distribution', tmdb: 'Données et notes des films fournies par TMDB.', attribution: 'Ce produit utilise l’API TMDB, sans être approuvé ni certifié par TMDB.', more: 'Afficher plus', noOverview: 'Aucun résumé disponible.', all: 'Tous les genres' },
  hi: { title: 'सिनेमा', subtitle: 'अपनी अगली पसंदीदा फ़िल्म खोजें', forYou: 'आपके लिए', popular: 'लोकप्रिय', top: 'सर्वश्रेष्ठ रेटिंग', upcoming: 'जल्द आ रहा है', search: 'फ़िल्म का शीर्षक…', watchlist: 'मेरी सूची', history: 'हाल ही में देखे', empty: 'कोई फ़िल्म नहीं मिली', loading: 'कैटलॉग लोड हो रहा है…', setup: 'कैटलॉग अभी कनेक्ट नहीं है', setupText: 'सर्वर पर TMDB_API_READ_ACCESS_TOKEN सेट नहीं है।', error: 'कैटलॉग लोड नहीं हो सका', retry: 'फिर कोशिश करें', details: 'फ़िल्म विवरण', watch: 'Lampa में खोलें', save: 'सूची में जोड़ें', saved: 'सूची में है', send: 'शेयर करें', votes: 'वोट', director: 'निर्देशक', cast: 'कलाकार', tmdb: 'फ़िल्म डेटा और रेटिंग TMDB द्वारा।', attribution: 'यह उत्पाद TMDB API का उपयोग करता है, लेकिन TMDB द्वारा समर्थित या प्रमाणित नहीं है।', more: 'और दिखाएँ', noOverview: 'विवरण उपलब्ध नहीं है।', all: 'सभी शैलियाँ' },
  id: { title: 'Film', subtitle: 'Temukan film favorit berikutnya', forYou: 'Untuk Anda', popular: 'Populer', top: 'Rating tertinggi', upcoming: 'Segera tayang', search: 'Judul film…', watchlist: 'Daftar saya', history: 'Baru dilihat', empty: 'Film tidak ditemukan', loading: 'Memuat katalog…', setup: 'Katalog belum terhubung', setupText: 'TMDB_API_READ_ACCESS_TOKEN belum diatur di server.', error: 'Katalog gagal dimuat', retry: 'Coba lagi', details: 'Detail film', watch: 'Buka di Lampa', save: 'Simpan ke daftar', saved: 'Tersimpan', send: 'Bagikan', votes: 'suara', director: 'Sutradara', cast: 'Pemeran', tmdb: 'Data dan rating film dari TMDB.', attribution: 'Produk ini menggunakan TMDB API, tetapi tidak didukung atau disertifikasi oleh TMDB.', more: 'Muat lainnya', noOverview: 'Deskripsi belum tersedia.', all: 'Semua genre' },
  it: { title: 'Cinema', subtitle: 'Scopri il tuo prossimo film preferito', forYou: 'Per te', popular: 'Popolari', top: 'Più votati', upcoming: 'In arrivo', search: 'Titolo del film…', watchlist: 'La mia lista', history: 'Visti di recente', empty: 'Nessun film trovato', loading: 'Caricamento catalogo…', setup: 'Catalogo non ancora collegato', setupText: 'TMDB_API_READ_ACCESS_TOKEN non è configurato sul server.', error: 'Impossibile caricare il catalogo', retry: 'Riprova', details: 'Dettagli del film', watch: 'Apri in Lampa', save: 'Aggiungi alla lista', saved: 'Nella lista', send: 'Condividi', votes: 'voti', director: 'Regia', cast: 'Cast', tmdb: 'Dati e valutazioni dei film forniti da TMDB.', attribution: 'Questo prodotto usa l’API TMDB, ma non è approvato né certificato da TMDB.', more: 'Carica altro', noOverview: 'Descrizione non ancora disponibile.', all: 'Tutti i generi' },
  ja: { title: 'シネマ', subtitle: '次のお気に入りの映画を見つけよう', forYou: 'おすすめ', popular: '人気', top: '高評価', upcoming: '近日公開', search: '映画タイトル…', watchlist: 'マイリスト', history: '最近見た作品', empty: '映画が見つかりません', loading: 'カタログを読み込み中…', setup: 'カタログは未接続です', setupText: 'サーバーに TMDB_API_READ_ACCESS_TOKEN が設定されていません。', error: 'カタログを読み込めませんでした', retry: '再試行', details: '作品情報', watch: 'Lampaで開く', save: 'リストに追加', saved: 'リストに保存済み', send: '共有', votes: '件の評価', director: '監督', cast: '出演', tmdb: '映画データと評価はTMDB提供です。', attribution: '本製品はTMDB APIを使用していますが、TMDBによる承認・認証を受けていません。', more: 'もっと見る', noOverview: 'あらすじはまだありません。', all: 'すべてのジャンル' },
  ko: { title: '시네마', subtitle: '다음으로 좋아할 영화를 찾아보세요', forYou: '추천', popular: '인기', top: '평점 높은 순', upcoming: '개봉 예정', search: '영화 제목…', watchlist: '내 목록', history: '최근 본 작품', empty: '영화를 찾을 수 없습니다', loading: '카탈로그 불러오는 중…', setup: '카탈로그가 아직 연결되지 않았습니다', setupText: '서버에 TMDB_API_READ_ACCESS_TOKEN이 설정되지 않았습니다.', error: '카탈로그를 불러오지 못했습니다', retry: '다시 시도', details: '영화 정보', watch: 'Lampa에서 열기', save: '목록에 추가', saved: '목록에 저장됨', send: '공유', votes: '개 평가', director: '감독', cast: '출연', tmdb: '영화 데이터와 평점은 TMDB에서 제공합니다.', attribution: '이 제품은 TMDB API를 사용하지만 TMDB의 승인이나 인증을 받지 않았습니다.', more: '더 보기', noOverview: '아직 소개가 없습니다.', all: '모든 장르' },
  nl: { title: 'Cinema', subtitle: 'Ontdek je volgende favoriete film', forYou: 'Voor jou', popular: 'Populair', top: 'Hoogst beoordeeld', upcoming: 'Binnenkort', search: 'Filmtitel…', watchlist: 'Mijn lijst', history: 'Recent bekeken', empty: 'Geen films gevonden', loading: 'Catalogus laden…', setup: 'Catalogus is nog niet gekoppeld', setupText: 'TMDB_API_READ_ACCESS_TOKEN ontbreekt op de server.', error: 'Catalogus laden mislukt', retry: 'Opnieuw proberen', details: 'Filmdetails', watch: 'Openen in Lampa', save: 'Toevoegen aan lijst', saved: 'In lijst', send: 'Delen', votes: 'stemmen', director: 'Regie', cast: 'Cast', tmdb: 'Filmgegevens en beoordelingen van TMDB.', attribution: 'Dit product gebruikt de TMDB API, maar is niet onderschreven of gecertificeerd door TMDB.', more: 'Meer laden', noOverview: 'Nog geen beschrijving beschikbaar.', all: 'Alle genres' },
  pl: { title: 'Kino', subtitle: 'Znajdź swój kolejny ulubiony film', forYou: 'Dla Ciebie', popular: 'Popularne', top: 'Najwyżej oceniane', upcoming: 'Wkrótce', search: 'Tytuł filmu…', watchlist: 'Moja lista', history: 'Ostatnio oglądane', empty: 'Nie znaleziono filmów', loading: 'Wczytywanie katalogu…', setup: 'Katalog nie jest jeszcze podłączony', setupText: 'Na serwerze brakuje TMDB_API_READ_ACCESS_TOKEN.', error: 'Nie udało się wczytać katalogu', retry: 'Spróbuj ponownie', details: 'Szczegóły filmu', watch: 'Otwórz w Lampa', save: 'Dodaj do listy', saved: 'Na liście', send: 'Udostępnij', votes: 'głosów', director: 'Reżyser', cast: 'Obsada', tmdb: 'Dane i oceny filmów pochodzą z TMDB.', attribution: 'Ten produkt korzysta z TMDB API, ale nie jest przez TMDB wspierany ani certyfikowany.', more: 'Pokaż więcej', noOverview: 'Brak opisu.', all: 'Wszystkie gatunki' },
  pt: { title: 'Cinema', subtitle: 'Encontre seu próximo filme favorito', forYou: 'Para você', popular: 'Populares', top: 'Mais bem avaliados', upcoming: 'Em breve', search: 'Título do filme…', watchlist: 'Minha lista', history: 'Vistos recentemente', empty: 'Nenhum filme encontrado', loading: 'Carregando catálogo…', setup: 'Catálogo ainda não conectado', setupText: 'TMDB_API_READ_ACCESS_TOKEN não está definido no servidor.', error: 'Não foi possível carregar o catálogo', retry: 'Tentar novamente', details: 'Detalhes do filme', watch: 'Abrir no Lampa', save: 'Adicionar à lista', saved: 'Na lista', send: 'Compartilhar', votes: 'votos', director: 'Direção', cast: 'Elenco', tmdb: 'Dados e avaliações de filmes fornecidos pelo TMDB.', attribution: 'Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.', more: 'Carregar mais', noOverview: 'Descrição ainda indisponível.', all: 'Todos os gêneros' },
  sv: { title: 'Film', subtitle: 'Hitta din nästa favoritfilm', forYou: 'För dig', popular: 'Populära', top: 'Högst betyg', upcoming: 'Kommande', search: 'Filmtitel…', watchlist: 'Min lista', history: 'Nyligen visade', empty: 'Inga filmer hittades', loading: 'Laddar katalog…', setup: 'Katalogen är inte ansluten ännu', setupText: 'TMDB_API_READ_ACCESS_TOKEN saknas på servern.', error: 'Kunde inte läsa in katalogen', retry: 'Försök igen', details: 'Filmdetaljer', watch: 'Öppna i Lampa', save: 'Lägg till i listan', saved: 'I listan', send: 'Dela', votes: 'röster', director: 'Regi', cast: 'Medverkande', tmdb: 'Filmdata och betyg tillhandahålls av TMDB.', attribution: 'Produkten använder TMDB API men stöds eller certifieras inte av TMDB.', more: 'Visa fler', noOverview: 'Ingen beskrivning tillgänglig ännu.', all: 'Alla genrer' },
  th: { title: 'ภาพยนตร์', subtitle: 'ค้นพบภาพยนตร์เรื่องโปรดเรื่องถัดไป', forYou: 'สำหรับคุณ', popular: 'ยอดนิยม', top: 'คะแนนสูงสุด', upcoming: 'เร็ว ๆ นี้', search: 'ชื่อภาพยนตร์…', watchlist: 'รายการของฉัน', history: 'ดูล่าสุด', empty: 'ไม่พบภาพยนตร์', loading: 'กำลังโหลดแคตตาล็อก…', setup: 'ยังไม่ได้เชื่อมต่อแคตตาล็อก', setupText: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า TMDB_API_READ_ACCESS_TOKEN', error: 'โหลดแคตตาล็อกไม่สำเร็จ', retry: 'ลองอีกครั้ง', details: 'รายละเอียดภาพยนตร์', watch: 'เปิดใน Lampa', save: 'เพิ่มในรายการ', saved: 'อยู่ในรายการแล้ว', send: 'แชร์', votes: 'คะแนนโหวต', director: 'ผู้กำกับ', cast: 'นักแสดง', tmdb: 'ข้อมูลและคะแนนภาพยนตร์จาก TMDB', attribution: 'ผลิตภัณฑ์นี้ใช้ TMDB API แต่ไม่ได้รับการรับรองหรือสนับสนุนจาก TMDB', more: 'โหลดเพิ่มเติม', noOverview: 'ยังไม่มีเรื่องย่อ', all: 'ทุกประเภท' },
  tr: { title: 'Sinema', subtitle: 'Sıradaki favori filmini keşfet', forYou: 'Senin için', popular: 'Popüler', top: 'En yüksek puanlı', upcoming: 'Yakında', search: 'Film adı…', watchlist: 'Listem', history: 'Son görüntülenenler', empty: 'Film bulunamadı', loading: 'Katalog yükleniyor…', setup: 'Katalog henüz bağlı değil', setupText: 'Sunucuda TMDB_API_READ_ACCESS_TOKEN ayarlanmamış.', error: 'Katalog yüklenemedi', retry: 'Tekrar dene', details: 'Film detayları', watch: 'Lampa’da aç', save: 'Listeme ekle', saved: 'Listemde', send: 'Paylaş', votes: 'oy', director: 'Yönetmen', cast: 'Oyuncular', tmdb: 'Film verileri ve puanları TMDB tarafından sağlanır.', attribution: 'Bu ürün TMDB API kullanır ancak TMDB tarafından onaylanmamış veya sertifikalandırılmamıştır.', more: 'Daha fazla göster', noOverview: 'Henüz açıklama yok.', all: 'Tüm türler' },
  vi: { title: 'Điện ảnh', subtitle: 'Tìm bộ phim yêu thích tiếp theo', forYou: 'Dành cho bạn', popular: 'Phổ biến', top: 'Đánh giá cao', upcoming: 'Sắp ra mắt', search: 'Tên phim…', watchlist: 'Danh sách của tôi', history: 'Xem gần đây', empty: 'Không tìm thấy phim', loading: 'Đang tải danh mục…', setup: 'Danh mục chưa được kết nối', setupText: 'Máy chủ chưa cấu hình TMDB_API_READ_ACCESS_TOKEN.', error: 'Không thể tải danh mục', retry: 'Thử lại', details: 'Thông tin phim', watch: 'Mở trong Lampa', save: 'Thêm vào danh sách', saved: 'Đã lưu', send: 'Chia sẻ', votes: 'lượt đánh giá', director: 'Đạo diễn', cast: 'Diễn viên', tmdb: 'Dữ liệu và điểm đánh giá phim do TMDB cung cấp.', attribution: 'Sản phẩm này sử dụng TMDB API nhưng không được TMDB chứng thực hoặc chứng nhận.', more: 'Tải thêm', noOverview: 'Chưa có mô tả.', all: 'Tất cả thể loại' },
  zh: { title: '电影', subtitle: '发现下一部最爱的电影', forYou: '为你推荐', popular: '热门', top: '高分电影', upcoming: '即将上映', search: '电影名称…', watchlist: '我的片单', history: '最近浏览', empty: '没有找到电影', loading: '正在加载目录…', setup: '目录尚未连接', setupText: '服务器尚未设置 TMDB_API_READ_ACCESS_TOKEN。', error: '无法加载电影目录', retry: '重试', details: '影片详情', watch: '在 Lampa 中打开', save: '加入片单', saved: '已加入片单', send: '分享', votes: '人评分', director: '导演', cast: '演员', tmdb: '电影资料和评分由 TMDB 提供。', attribution: '本产品使用 TMDB API，但未获得 TMDB 的认可或认证。', more: '加载更多', noOverview: '暂无简介。', all: '所有类型' },
  ar: { title: 'السينما', subtitle: 'اكتشف فيلمك المفضل القادم', forYou: 'من أجلك', popular: 'الأكثر شعبية', top: 'الأعلى تقييماً', upcoming: 'قريباً', search: 'عنوان الفيلم…', watchlist: 'قائمتي', history: 'شوهد مؤخراً', empty: 'لم يتم العثور على أفلام', loading: 'جارٍ تحميل الكتالوج…', setup: 'الكتالوج غير متصل بعد', setupText: 'لم يتم إعداد TMDB_API_READ_ACCESS_TOKEN على الخادم.', error: 'تعذر تحميل الكتالوج', retry: 'إعادة المحاولة', details: 'تفاصيل الفيلم', watch: 'افتح في Lampa', save: 'أضف إلى قائمتي', saved: 'في قائمتي', send: 'مشاركة', votes: 'تقييماً', director: 'المخرج', cast: 'طاقم التمثيل', tmdb: 'بيانات الأفلام وتقييماتها مقدمة من TMDB.', attribution: 'يستخدم هذا المنتج TMDB API ولكنه غير معتمد أو موصى به من TMDB.', more: 'عرض المزيد', noOverview: 'لا يوجد ملخص متاح بعد.', all: 'كل الأنواع' },
};

export interface MoviesScreenProps { onBack?: () => void; onSendToChat?: (text: string, movie: Movie) => void }
export const MoviesScreen: React.FC<MoviesScreenProps> = ({ onBack, onSendToChat }) => {
  const { language, t } = useLanguage();
  const ru = language.startsWith('ru');
  const labels = copy[language.split('-')[0] as keyof typeof copy] ?? copy.en;
  const apiLanguage = LANGS[language.split('-')[0]] || 'en-US';
  const [category, setCategory] = useState<Category>('trending');
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [movieCache, setMovieCache] = useState<Movie[]>(() => readMovieCache());
  const [genres, setGenres] = useState<Genre[]>([]);
  const [genreId, setGenreId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<'setup' | 'network' | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>(() => readIds(LIST_KEY));
  const [history, setHistory] = useState<string[]>(() => readIds(HISTORY_KEY));
  const [selected, setSelected] = useState<Movie | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);
  const listRequestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(query.trim()), query.trim() ? 280 : 0);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    void catalogFetch<{ genres: Genre[] }>(`/api/movies/genres?language=${encodeURIComponent(apiLanguage)}`, controller.signal)
      .then((data) => setGenres(data.genres || []))
      .catch(() => { /* The main request shows the actionable connection error. */ });
    return () => controller.abort();
  }, [apiLanguage]);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    listRequestRef.current?.abort();
    const controller = new AbortController();
    listRequestRef.current = controller;
    if (append) setLoadingMore(true); else { setLoading(true); setError(null); }
    try {
      const params = new URLSearchParams({ category, language: apiLanguage, page: String(nextPage) });
      if (searchQuery) params.set('query', searchQuery);
      const data = await catalogFetch<{ results: TmdbMovie[]; totalPages: number }>(
        `/api/movies?${params.toString()}`,
        controller.signal,
      );
      // Ignore responses from searches/categories that were superseded while in flight.
      if (controller.signal.aborted) return;
      const incoming = (data.results || []).map(toMovie);
      setMovies((previous) => append ? [...previous, ...incoming] : incoming);
      setMovieCache((previous) => {
        const byId = new Map(previous.map((movie) => [movie.id, movie]));
        incoming.forEach((movie) => { const existing = byId.get(movie.id); byId.set(movie.id, existing ? { ...existing, ...movie } : movie); });
        const next = Array.from(byId.values()).slice(-250);
        localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        return next;
      });
      setPage(nextPage);
      setTotalPages(data.totalPages || 1);
      setError(null);
    } catch (cause) {
      if (controller.signal.aborted || (cause && typeof cause === 'object' && 'name' in cause && cause.name === 'AbortError')) return;
      const status = (cause as Error & { status?: number }).status;
      setError(status === 503 && (cause as Error).message === 'MOVIE_CATALOG_NOT_CONFIGURED' ? 'setup' : 'network');
      if (!append) setMovies([]);
    } finally {
      if (listRequestRef.current === controller) {
        listRequestRef.current = null;
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    }
  }, [category, apiLanguage, searchQuery]);

  useEffect(() => {
    void load(1, false);
    return () => { listRequestRef.current?.abort(); };
  }, [load]);

  const visibleMovies = useMemo(() => {
    const source = showWatchlist ? movieCache.filter((movie) => watchlist.includes(movie.id)) : movies;
    return source.map((movie) => ({ ...movie, genres: movie.genres.length ? movie.genres : movie.genreIds.map((id) => genres.find((genre) => genre.id === id)?.name).filter((name): name is string => Boolean(name)) })).filter((movie) => genreId === null || movie.genreIds.includes(genreId));
  }, [movies, movieCache, genres, genreId, showWatchlist, watchlist]);

  const toggleWatchlist = (movie: Movie) => {
    triggerHaptic('light');
    setWatchlist((current) => {
      const next = current.includes(movie.id) ? current.filter((id) => id !== movie.id) : [movie.id, ...current];
      localStorage.setItem(LIST_KEY, JSON.stringify(next));
      return next;
    });
  };

  const openMovie = async (movie: Movie) => {
    triggerHaptic('light');
    setSelected(movie);
    setDetailLoading(true);
    const next = [movie.id, ...history.filter((id) => id !== movie.id)].slice(0, 30);
    setHistory(next);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    try {
      const raw = await catalogFetch<TmdbMovie>(`/api/movies/${encodeURIComponent(movie.id)}?language=${encodeURIComponent(apiLanguage)}`);
      const detailed = { ...movie, ...toMovie(raw) };
      setSelected((current) => current?.id === movie.id ? detailed : current);
      setMovieCache((previous) => {
        const next = previous.filter((item) => item.id !== movie.id).concat(detailed).slice(-250);
        localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        return next;
      });
    } catch { /* Keep the useful list-card details if the detail endpoint is offline. */ }
    finally { setDetailLoading(false); }
  };

  const shareMovie = async (movie: Movie) => {
    const url = `https://www.themoviedb.org/movie/${movie.id}`;
    const text = `🎬 ${movie.title} (${movie.year || '—'}) · ★ ${movie.rating.toFixed(1)}\n${movie.description}`;
    try {
      if (onSendToChat) onSendToChat(text + `\n${url}`, movie);
      else if (typeof navigator.share === 'function') await navigator.share({ title: movie.title, text, url });
      else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text + `\n${url}`);
      else throw new Error('SHARE_UNAVAILABLE');
      triggerHaptic('success');
    } catch (error) {
      // Closing the native share sheet is a user cancellation, not a failure.
      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return;
      triggerHaptic('error');
    }
  };

  const categories: Array<{ id: Category; label: string }> = [
    { id: 'trending', label: labels.forYou }, { id: 'popular', label: labels.popular },
    { id: 'top_rated', label: labels.top }, { id: 'upcoming', label: labels.upcoming },
  ];

  return (
    <main data-testid="movies-screen" className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
      <header className="z-10 shrink-0 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-4 pb-3 pt-[max(0.8rem,var(--nova-safe-top))] backdrop-blur-xl sm:px-7">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          {onBack && <button type="button" onClick={onBack} aria-label={t('common.back')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--nova-border-color)] bg-[var(--nova-surface)]"><ArrowLeft size={18}/></button>}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.22em] text-[var(--nova-accent-color)]"><Film size={13}/> MESS&ANGER · CINEMA</div>
            <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight">{labels.title}</h1>
          </div>
          <button type="button" onClick={() => setShowWatchlist((v) => !v)} aria-pressed={showWatchlist} data-testid="movies-favorites-toggle" className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${showWatchlist ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]' : 'border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)]'}`}><Bookmark size={15}/><span className="hidden sm:inline">{labels.watchlist}</span><span>{watchlist.length}</span></button>
        </div>
        <div className="mx-auto mt-3 flex max-w-7xl items-center gap-3">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-3 focus-within:border-[var(--nova-accent-color)]">
            <Search size={16} className="shrink-0 text-[var(--nova-text-muted)]"/>
            <input data-testid="movies-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShowWatchlist(false); }} placeholder={labels.search} aria-label={labels.search} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--nova-text-muted)]"/>
            {query && <button type="button" onClick={() => setQuery('')} aria-label={ru ? 'Очистить поиск' : 'Clear search'}><X size={15}/></button>}
          </label>
          <a href="https://lampa.mx" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--nova-accent-color)] px-3 text-xs font-bold text-white"><ExternalLink size={14}/><span className="hidden min-[380px]:inline">Lampa</span></a>
        </div>
        <nav className="mx-auto mt-3 flex max-w-7xl gap-5 overflow-x-auto [scrollbar-width:none]" aria-label={ru ? 'Разделы каталога' : 'Catalog sections'}>
          {categories.map((item) => <button key={item.id} type="button" onClick={() => { setCategory(item.id); setShowWatchlist(false); setGenreId(null); }} className={`relative shrink-0 pb-1.5 text-sm font-semibold ${category === item.id && !showWatchlist ? 'text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>{item.label}{category === item.id && !showWatchlist && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--nova-accent-color)]"/>}</button>)}
          <button type="button" onClick={() => setShowWatchlist(true)} className={`shrink-0 pb-1.5 text-sm font-semibold ${showWatchlist ? 'text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>{labels.watchlist}</button>
        </nav>
        {genres.length > 0 && <div className="mx-auto mt-3 flex max-w-7xl gap-2 overflow-x-auto [scrollbar-width:none]">{[{id: -1, name: labels.all}, ...genres].map((genre) => <button key={genre.id} type="button" onClick={() => setGenreId(genre.id === -1 ? null : genre.id)} className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-medium ${(genre.id === -1 ? genreId === null : genreId === genre.id) ? 'bg-[var(--nova-accent-color)] text-white' : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-secondary)]'}`}>{genre.name}</button>)}</div>}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-4 sm:px-7">
        <div className="mx-auto max-w-7xl">
          {loading && <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--nova-text-muted)]"><LoaderCircle className="animate-spin" size={18}/>{labels.loading}</div>}
          {!loading && error && <section className="mx-auto max-w-lg rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] p-6 text-center"><Film className="mx-auto mb-3 text-[var(--nova-accent-color)]" size={28}/><h2 className="font-semibold">{error === 'setup' ? labels.setup : labels.error}</h2><p className="mt-2 text-sm text-[var(--nova-text-secondary)]">{error === 'setup' ? labels.setupText : (ru ? 'Проверьте соединение и попробуйте ещё раз.' : 'Check your connection and try again.')}</p><button type="button" onClick={() => void load(1, false)} className="mt-4 rounded-lg bg-[var(--nova-accent-color)] px-4 py-2 text-sm font-semibold text-white">{labels.retry}</button></section>}
          {!loading && !error && visibleMovies.length === 0 && <div className="py-16 text-center text-sm text-[var(--nova-text-muted)]">{labels.empty}</div>}
          {!loading && !error && visibleMovies.length > 0 && (
            <>
              {!searchQuery && !showWatchlist && category === 'trending' && visibleMovies[0] && (
                <button type="button" onClick={() => void openMovie(visibleMovies[0])} className="group relative mb-6 flex min-h-[230px] w-full items-end overflow-hidden rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-left sm:min-h-[300px]">
                  {visibleMovies[0].backdropUrl && <img src={visibleMovies[0].backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"/>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/5"/>
                  <div className="relative max-w-2xl p-5 sm:p-8"><span className="text-[10px] font-bold uppercase tracking-[.2em] text-white/70">{labels.forYou}</span><h2 className="mt-2 text-2xl font-bold text-white sm:text-4xl">{visibleMovies[0].title}</h2><div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/80"><span>{visibleMovies[0].year || '—'}</span><span className="inline-flex items-center gap-1 text-amber-300"><Star size={13} fill="currentColor"/>{visibleMovies[0].rating.toFixed(1)} <span className="text-white/55">TMDB</span></span>{visibleMovies[0].voteCount > 0 && <span className="text-white/75">{formatVoteCount(visibleMovies[0].voteCount, apiLanguage)} {labels.votes}</span>}<span>{visibleMovies[0].genres.join(' · ')}</span></div><p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/80">{visibleMovies[0].description}</p><span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-white">{labels.details}<ChevronRight size={14}/></span></div>
                </button>
              )}
              <section aria-label={labels.title}>
                <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">{searchQuery ? (ru ? 'Результаты поиска' : 'Search results') : showWatchlist ? labels.watchlist : categories.find((x) => x.id === category)?.label}</h2><span className="text-[11px] text-[var(--nova-text-muted)]">{visibleMovies.length}</span></div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 min-[520px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {visibleMovies.map((movie) => (
                    <article key={movie.id} data-testid={`movie-card-${movie.id}`} className="min-w-0">
                      <button type="button" onClick={() => void openMovie(movie)} className="group relative block aspect-[2/3] w-full overflow-hidden rounded-md bg-[var(--nova-surface-raised)] text-left">
                        {movie.posterUrl ? <img src={movie.posterUrl} alt={movie.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.035]"/> : <div className="flex h-full items-center justify-center text-[var(--nova-text-muted)]"><Film size={30}/></div>}
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-1 text-[11px] font-bold text-amber-300"><Star size={11} fill="currentColor"/>{movie.rating.toFixed(1)}</span>
                      </button>
                      <div className="mt-2 flex items-start gap-1"><button type="button" onClick={() => void openMovie(movie)} className="min-w-0 flex-1 text-left"><h3 className="line-clamp-2 text-[13px] font-semibold leading-snug">{movie.title}</h3><p className="mt-1 truncate text-[11px] text-[var(--nova-text-muted)]">{movie.year || '—'}{movie.genres[0] ? ` · ${movie.genres[0]}` : ''}</p>{movie.voteCount > 0 && <p data-testid={`movie-vote-count-${movie.id}`} className="mt-1 text-[10px] text-[var(--nova-text-muted)]">{formatVoteCount(movie.voteCount, apiLanguage)} {labels.votes}</p>}</button><button type="button" onClick={() => toggleWatchlist(movie)} aria-label={watchlist.includes(movie.id) ? labels.saved : labels.save} className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${watchlist.includes(movie.id) ? 'text-[var(--nova-accent-color)]' : 'text-[var(--nova-text-muted)]'}`}><Bookmark size={15} fill={watchlist.includes(movie.id) ? 'currentColor' : 'none'}/></button></div>
                    </article>
                  ))}
                </div>
              </section>
              {page < totalPages && !showWatchlist && <div className="flex justify-center py-8"><button type="button" disabled={loadingMore} onClick={() => void load(page + 1, true)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-4 text-sm font-semibold disabled:opacity-50">{loadingMore && <LoaderCircle size={15} className="animate-spin"/>}{labels.more}</button></div>}
            </>
          )}
          {history.length > 0 && !loading && !showWatchlist && <section className="mt-8 border-t border-[var(--nova-border-color)] pt-4"><h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--nova-text-muted)]"><Clock3 size={13}/>{labels.history}</h2><div className="flex flex-wrap gap-2">{history.slice(0, 8).map((id) => { const movie = movieCache.find((item) => item.id === id); return movie ? <button key={id} type="button" onClick={() => void openMovie(movie)} className="rounded-md border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-2.5 py-2 text-xs">{movie.title}</button> : null; })}</div></section>}
          <footer className="mt-10 flex items-center gap-3 border-t border-[var(--nova-border-color)] py-4 text-[10px] text-[var(--nova-text-muted)]"><img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_square_2-d537fb228cf3ded904ef09b136fe3fec72548ebc1fea3fbbd1ad9e36364db38.svg" alt="TMDB" className="h-8 w-auto shrink-0 object-contain" loading="lazy"/><div><p>{labels.tmdb}</p><p className="mt-1">{labels.attribution} <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="underline">TMDB</a></p></div></footer>
        </div>
      </div>

      {selected && <div role="presentation" className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setSelected(null)}>
        <section role="dialog" aria-modal="true" aria-labelledby="movie-detail-title" data-testid="movie-detail" onClick={(event) => event.stopPropagation()} className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] shadow-2xl sm:rounded-xl">
          <div className="relative min-h-[230px] shrink-0 bg-[var(--nova-surface-raised)] sm:min-h-[300px]">
            {selected.backdropUrl && <img src={selected.backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover"/>}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--nova-surface)] via-black/45 to-black/10"/>
            <button type="button" onClick={() => setSelected(null)} aria-label={t('common.close')} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-md bg-black/65 text-white"><X size={17}/></button>
            <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-4 sm:p-6">
              {selected.posterUrl && <img src={selected.posterUrl} alt="" className="hidden w-24 rounded-md shadow-xl sm:block"/>}
              <div className="min-w-0"><h2 id="movie-detail-title" className="text-2xl font-bold text-white sm:text-3xl">{selected.title}</h2><p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/80"><span>{selected.year || '—'}</span><span className="inline-flex items-center gap-1 text-amber-300"><Star size={13} fill="currentColor"/>{selected.rating.toFixed(1)}</span><span>{selected.voteCount.toLocaleString()} {labels.votes}</span>{selected.runtime ? <span>{selected.runtime} {ru ? 'мин' : 'min'}</span> : null}</p><p className="mt-2 text-xs text-white/75">{selected.genres.join(' · ')}</p></div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">{labels.details}</h3>
            <p className="text-sm leading-relaxed text-[var(--nova-text-secondary)]">{selected.description || labels.noOverview}</p>
            {selected.director && <p className="mt-4 text-xs"><span className="text-[var(--nova-text-muted)]">{labels.director}: </span>{selected.director}</p>}
            {selected.cast?.length ? <p className="mt-2 text-xs leading-relaxed"><span className="text-[var(--nova-text-muted)]">{labels.cast}: </span>{selected.cast.join(', ')}</p> : null}
            {detailLoading && <p className="mt-3 flex items-center gap-2 text-xs text-[var(--nova-text-muted)]"><LoaderCircle size={14} className="animate-spin"/>{labels.loading}</p>}
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button type="button" onClick={() => toggleWatchlist(selected)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-xs font-semibold">{watchlist.includes(selected.id) ? <Check size={15}/> : <Bookmark size={15}/ >}{watchlist.includes(selected.id) ? labels.saved : labels.save}</button>
              <button type="button" onClick={() => void shareMovie(selected)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-xs font-semibold"><Send size={15}/>{labels.send}</button>
              <a href="https://lampa.mx" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[var(--nova-accent-color)] text-xs font-bold text-white"><ExternalLink size={15}/>{labels.watch}</a>
            </div>
            <p className="mt-3 text-[10px] text-[var(--nova-text-muted)]">{ru ? 'Открывается внешний каталог Lampa. Доступность фильмов и условия просмотра определяются самим сервисом.' : 'Opens the external Lampa catalogue. Availability and viewing terms are determined by that service.'}</p>
          </div>
        </section>
      </div>}
    </main>
  );
};
export default MoviesScreen;
