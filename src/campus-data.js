export const STOPS = [
  {
    id: 'rektorat',
    name: 'Gedung Rektorat',
    short: 'Rektorat',
    category: 'Administrasi kampus',
    description:
      'Menara setinggi 34 meter ini menjadi titik nol kampus. Di balik fasad kremnya ada layanan akademik satu atap, ruang sidang senat, dan plaza yang dipakai untuk upacara serta wisuda.',
    facilities: ['Layanan akademik satu atap', 'Ruang sidang senat', 'Plaza upacara', 'Lobi informasi'],
    view: { pos: [44, 30, 26], target: [0, 12, -56] },
    label: [0, 37, -1],
  },
  {
    id: 'perpustakaan',
    name: 'Perpustakaan Pusat',
    short: 'Perpustakaan',
    category: 'Literasi & riset',
    description:
      'Enam pilar beton menyambut di pintu masuk, sementara di dalamnya tersimpan lebih dari 120 ribu koleksi. Ada ruang baca hening, ruang diskusi kelompok, dan akses jurnal digital sepanjang hari.',
    facilities: ['120.000+ koleksi', 'Ruang baca hening', 'Jurnal digital 24 jam', 'Ruang diskusi'],
    view: { pos: [-24, 21, 34], target: [-54, 7, -8] },
    label: [0, 18, 0],
  },
  {
    id: 'teknik',
    name: 'Fakultas Teknik',
    short: 'Teknik',
    category: 'Rekayasa & laboratorium',
    description:
      'Blok utama berisi ruang kuliah dan studio, dengan sayap laboratorium untuk robotika, manufaktur, dan energi. Bengkel di lantai dasar terbuka untuk seluruh mahasiswa.',
    facilities: ['Lab robotika', 'Bengkel manufaktur', 'Studio desain', 'Panel surya atap'],
    view: { pos: [24, 24, 30], target: [56, 9, -12] },
    label: [0, 24, 0],
  },
  {
    id: 'auditorium',
    name: 'Auditorium',
    short: 'Auditorium',
    category: 'Seni & acara',
    description:
      'Kubah setinggi 20 meter menaungi 1.800 kursi. Gedung ini menjadi rumah bagi konser, seminar nasional, dan pentas teater tahunan kampus.',
    facilities: ['1.800 kursi', 'Panggung teater', 'Tata suara profesional', 'Ruang rias'],
    view: { pos: [-18, 20, 74], target: [-54, 7, 46] },
    label: [0, 22, 0],
  },
  {
    id: 'kantin',
    name: 'Kantin & Teras',
    short: 'Kantin',
    category: 'Ruang bersama',
    description:
      'Pusat kehidupan sehari-hari kampus: empat puluh tenan makanan, teras beratap untuk belajar santai, dan panggung kecil untuk musik akustik Jumat sore.',
    facilities: ['40 tenan makanan', 'Teras belajar', 'Panggung akustik', 'Wi-Fi gratis'],
    view: { pos: [18, 15, 70], target: [46, 5, 46] },
    label: [0, 13, 0],
  },
  {
    id: 'lapangan',
    name: 'Lapangan Olahraga',
    short: 'Lapangan',
    category: 'Atletik & rekreasi',
    description:
      'Satu lintasan atletik melingkar mengelilingi lapangan serbaguna. Dipakai untuk sepak bola, voli, dan kelas olahraga pagi, dengan lampu yang menyala sampai pukul sepuluh malam.',
    facilities: ['Lintasan atletik', 'Lampu 14 meter', 'Lapangan serbaguna', 'Gedung olahraga'],
    view: { pos: [20, 34, 112], target: [74, 2, 74] },
    label: [0, 17, 0],
  },
];
