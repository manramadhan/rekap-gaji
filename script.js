let myChart = null;

const daftarMotivasi = [
    "“Jangan menabung apa yang tersisa setelah berbelanja, tetapi berbelanjalah apa yang tersisa setelah menabung.” – Warren Buffett",
    "“Kendalikan uang Anda, atau uang akan mengendalikan Anda.” – Dave Ramsey",
    "“Kebebasan finansial adalah tentang memiliki pilihan.” – Bob Proctor",
    "“Sedikit demi sedikit, lama-lama menjadi bukit. Konsistensi adalah kunci menabung.”",
    "“Investasi terbaik adalah investasi pada diri sendiri dan masa depan finansial yang disiplin.”"
];

function financeApp() {
    const today = new Date();
    
    return {
        bulanAktif: String(today.getMonth() + 1).padStart(2, '0'),
        tahunAktif: today.getFullYear(),
        motivasiAktif: daftarMotivasi[Math.floor(Math.random() * daftarMotivasi.length)],

        db: JSON.parse(localStorage.getItem('financeDB_v3')) || {
            records: {},
            goalsTahun: {}
        },

        formPendapatan: { sumber: '', tipe: 'Utama', jumlah: '' },
        formTabungan: { keterangan: '', prioritas: 'High', jumlah: '' },
        formPengeluaranTetap: { keterangan: '', prioritas: 'High', jumlah: '' },
        formPengeluaranTidakTetap: { tanggal: '', keterangan: '', kuantitas: 1, jumlah: '' },
        formGoalTahun: '',
        formGoalBulan: '',

        initApp() {
            this.$watch('bulanAktif', () => { this.updateChart(); });
            this.$watch('tahunAktif', () => { this.updateChart(); });
            setTimeout(() => this.initCharts(), 100);
        },

        get periode() {
            return `${this.tahunAktif}-${this.bulanAktif}`;
        },
        
        get currentData() {
            if (!this.db.records[this.periode]) {
                this.db.records[this.periode] = {
                    pendapatan: [], tabungan: [], pengeluaranTetap: [], pengeluaranTidakTetap: [], goalsBulan: []
                };
            }
            return this.db.records[this.periode];
        },
        
        get currentGoalsTahun() {
            if (!this.db.goalsTahun[this.tahunAktif]) {
                this.db.goalsTahun[this.tahunAktif] = [];
            }
            return this.db.goalsTahun[this.tahunAktif];
        },

        formatInputRupiah(event, formObj, key) {
            let input = event.target.value;
            let angkaBersih = input.replace(/[^,\d]/g, '');
            if (angkaBersih === '') {
                formObj[key] = '';
                return;
            }
            let format = new Intl.NumberFormat('id-ID').format(angkaBersih);
            formObj[key] = format;
        },

        getCleanNumber(formattedString) {
            if (!formattedString) return 0;
            return Number(String(formattedString).replace(/\./g, '')) || 0;
        },

        simpanData() {
            localStorage.setItem('financeDB_v3', JSON.stringify(this.db));
            this.updateChart();
        },

        gantiBulan(arah) {
            let date = new Date(this.tahunAktif, parseInt(this.bulanAktif) - 1 + arah, 1);
            this.bulanAktif = String(date.getMonth() + 1).padStart(2, '0');
            this.tahunAktif = date.getFullYear();
        },

        namaBulanTahun() {
            const namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
            return `${namaBulan[parseInt(this.bulanAktif) - 1]} ${this.tahunAktif}`;
        },

        gantiMotivasi() {
            this.motivasiAktif = daftarMotivasi[Math.floor(Math.random() * daftarMotivasi.length)];
        },

        formatRupiah(angka) {
            return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka || 0);
        },

        getBadgeColor(prioritas) {
            switch(prioritas) {
                case 'High': return 'bg-rose-50 text-rose-700 border border-rose-200';
                case 'Medium': return 'bg-amber-50 text-amber-700 border border-amber-200';
                case 'Low': return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
                case 'Optional': return 'bg-gray-50 text-gray-600 border border-gray-200';
                default: return 'bg-gray-50 text-gray-600 border border-gray-200';
            }
        },

        // --- FUNGSI TAMBAH & HAPUS DATA ---

        addPendapatan() {
            this.currentData.pendapatan.push({ ...this.formPendapatan });
            this.formPendapatan = { sumber: '', tipe: 'Utama', jumlah: '' };
            this.simpanData();
        },

        addTabungan() {
            let bersih = { ...this.formTabungan };
            bersih.jumlah = this.getCleanNumber(bersih.jumlah);
            
            if (!bersih.keterangan.trim() || bersih.jumlah <= 0) return;

            // Cek apakah tabungan dengan nama dan prioritas yang sama sudah ada di bulan ini
            let existingIndex = this.currentData.tabungan.findIndex(
                item => item.keterangan.trim().toLowerCase() === bersih.keterangan.trim().toLowerCase() && 
                        item.prioritas === bersih.prioritas
            );

            if (existingIndex !== -1) {
                // Jika sudah ada, jumlahkan nominalnya secara otomatis
                let currentJumlah = this.getCleanNumber(this.currentData.tabungan[existingIndex].jumlah);
                let totalBaru = currentJumlah + bersih.jumlah;
                
                // Format kembali ke bentuk Rupiah string agar konsisten
                this.currentData.tabungan[existingIndex].jumlah = new Intl.NumberFormat('id-ID').format(totalBaru);
            } else {
                // Jika belum ada, buat baris baru
                this.currentData.tabungan.push({ ...this.formTabungan });
            }

            this.formTabungan = { keterangan: '', prioritas: 'High', jumlah: '' };
            this.simpanData();
        },

        addPengeluaranTetap() {
            this.currentData.pengeluaranTetap.push({ ...this.formPengeluaranTetap });
            this.formPengeluaranTetap = { keterangan: '', prioritas: 'High', jumlah: '' };
            this.simpanData();
        },

        addPengeluaranTidakTetap() {
            this.currentData.pengeluaranTidakTetap.push({ ...this.formPengeluaranTidakTetap });
            this.formPengeluaranTidakTetap = { tanggal: '', keterangan: '', kuantitas: 1, jumlah: '' };
            this.simpanData();
        },

        hapusItem(tipe, index) {
            this.currentData[tipe].splice(index, 1);
            this.simpanData();
        },

        addGoal(tipe) {
            if (tipe === 'tahun') {
                if (!this.formGoalTahun.trim()) return;
                this.currentGoalsTahun.push({ teks: this.formGoalTahun, selesai: false });
                this.formGoalTahun = '';
            } else {
                if (!this.formGoalBulan.trim()) return;
                this.currentData.goalsBulan.push({ teks: this.formGoalBulan, selesai: false });
                this.formGoalBulan = '';
            }
            this.simpanData();
        },

        hapusGoal(tipe, index) {
            if (tipe === 'tahun') {
                this.currentGoalsTahun.splice(index, 1);
            } else {
                this.currentData.goalsBulan.splice(index, 1);
            }
            this.simpanData();
        },

        // --- FUNGSI CHART / GRAFIK ---

        initCharts() {
            const ctx = document.getElementById('financeChart');
            if (!ctx) return;

            myChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['Pendapatan', 'Tabungan', 'Pengeluaran Tetap', 'Pengeluaran Tidak Tetap'],
                    datasets: [{
                        label: 'Jumlah (Rp)',
                        data: [
                            this.totalPendapatan(),
                            this.totalTabungan(),
                            this.totalPengeluaranTetap(),
                            this.totalPengeluaranTidakTetap()
                        ],
                        backgroundColor: [
                            'rgba(16, 185, 129, 0.2)',
                            'rgba(59, 130, 246, 0.2)',
                            'rgba(244, 63, 94, 0.2)',
                            'rgba(251, 191, 36, 0.2)'
                        ],
                        borderColor: [
                            'rgb(16, 185, 129)',
                            'rgb(59, 130, 246)',
                            'rgb(244, 63, 94)',
                            'rgb(251, 191, 36)'
                        ],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        },

        updateChart() {
            if (!myChart) return;
            myChart.data.datasets[0].data = [
                this.totalPendapatan(),
                this.totalTabungan(),
                this.totalPengeluaranTetap(),
                this.totalPengeluaranTidakTetap()
            ];
            myChart.update();
        },

        totalPendapatan() {
            return this.currentData.pendapatan.reduce((acc, item) => acc + this.getCleanNumber(item.jumlah), 0);
        },

        totalTabungan() {
            return this.currentData.tabungan.reduce((acc, item) => acc + this.getCleanNumber(item.jumlah), 0);
        },

        totalPengeluaranTetap() {
            return this.currentData.pengeluaranTetap.reduce((acc, item) => acc + this.getCleanNumber(item.jumlah), 0);
        },

        totalPengeluaranTidakTetap() {
            return this.currentData.pengeluaranTidakTetap.reduce((acc, item) => acc + this.getCleanNumber(item.jumlah), 0);
        },

        totalPengeluaran() {
            return this.totalPengeluaranTetap() + this.totalPengeluaranTidakTetap();
        },

        sisaUang() {
            return this.totalPendapatan() - (this.totalTabungan() + this.totalPengeluaran());
        },

        // --- FUNGSI NOTIFIKASI STATUS KEUANGAN ---

        hitungTotalPemasukanBulanIni() {
            return this.totalPendapatan();
        },

        hitungTotalPengeluaranBulanIni() {
            return this.totalPengeluaran();
        },

        getStatusBoros() {
            let pemasukan = this.hitungTotalPemasukanBulanIni();
            let pengeluaran = this.hitungTotalPengeluaranBulanIni();

            if (pemasukan === 0) {
                return { status: 'aman', pesan: 'Belum ada data pendapatan yang dimasukkan.' };
            }

            let rasio = (pengeluaran / pemasukan) * 100;

            if (rasio > 100) {
                return { status: 'kritis', pesan: 'Darurat! Pengeluaran Anda melebihi total pendapatan bulan ini.' };
            } else if (rasio >= 80) {
                return { status: 'bahaya', pesan: 'Waspada! Pengeluaran sudah memakan lebih dari 80% pemasukan.' };
            } else if (rasio >= 60) {
                return { status: 'peringatan', pesan: 'Hati-hati, pengeluaran mulai mendekati batas wajar.' };
            } else if (rasio >= 40) {
                return { status: 'aman', pesan: 'Keuangan Anda dalam kondisi stabil dan terkontrol.' };
            } else {
                return { status: 'hemat', pesan: 'Hebat! Anda sangat hemat dan berhasil menekan pengeluaran.' };
            }
        },

        // --- FUNGSI PERSENTASE GOALS ---

        hitungPersentaseTahun() {
            let goals = this.currentGoalsTahun;
            if (goals.length === 0) return 0;
            let selesai = goals.filter(g => g.selesai).length;
            return Math.round((selesai / goals.length) * 100);
        },

        hitungPersentaseBulan() {
            let goals = this.currentData.goalsBulan;
            if (goals.length === 0) return 0;
            let selesai = goals.filter(g => g.selesai).length;
            return Math.round((selesai / goals.length) * 100);
        }
    };
}