# Daftar Menu Dinapos

Dokumen ini menjadi sumber data menu. Setelah angkanya final, isinya dipindahkan ke `shared/products.js`. Aturan penggunaan menu ada di [spec.md](spec.md) bagian 3.

## Cara Membaca

- Kolom **No** adalah **nomor komentar yang permanen**. Penonton yang mengetik `13` di Truck Cafe selalu memesan menu nomor 13, walaupun belum tampil di layar.
- Di layar hanya tampil **5 menu sekaligus** dengan nomor aslinya, dan menu yang tampil berputar berkala menurut kategori (spec bagian 3.3).
- **Nama**: tampil di layar dan daftar perintah komentar. Maksimal 18 karakter.
- **Kategori**: dipakai untuk komposisi 5 menu yang tampil. Kategori yang dipakai tiap tema: Makanan, Snack, Minuman (Minimarket: Sembako, Snack, Minuman).
- **Harga (Rp)**: disimpan di data sebagai referensi dan tidak dihitung sistem. Belum ditampilkan di layar.
- **Aset**: nama file ikon tanpa ekstensi di `client/public/assets/props/dinapos/menu/`. Menu yang sama di beberapa tema memakai satu file yang sama.
- **Ucapan TTS**: cara menyebut menu oleh suara. Kosong berarti dibaca apa adanya dari kolom Nama.
- Jumlah menu: Truck Cafe 16, Restoran 23, Minimarket 10 (maksimal 10). Menambah menu berarti menambah baris dengan nomor berikutnya, jangan mengubah nomor yang sudah ada.

## Truck Cafe

| No | Nama | Kategori | Harga (Rp) | Aset | Ucapan TTS |
| --- | --- | --- | --- | --- | --- |
| 1 | Burger | Makanan | 25.000 | burger | |
| 2 | Ayam Geprek | Makanan | 20.000 | ayam-geprek | |
| 3 | Nasi Goreng | Makanan | 18.000 | nasi-goreng | |
| 4 | Sate | Makanan | 25.000 | sate | |
| 5 | Pisang Goreng | Snack | 12.000 | pisang-goreng | |
| 6 | Mie Goreng | Makanan | 15.000 | mie-goreng | |
| 7 | Ice Cream | Snack | 10.000 | ice-cream | es krim |
| 8 | Matcha | Minuman | 22.000 | matcha | macha |
| 9 | Coklat | Minuman | 18.000 | coklat | |
| 10 | Americano | Minuman | 18.000 | americano | amerikano |
| 11 | Latte Art | Minuman | 25.000 | latte-art | late art |
| 12 | Teh | Minuman | 6.000 | teh | |
| 13 | STMJ | Minuman | 15.000 | stmj | Es Te Em Je |
| 14 | Wedang Uwuh | Minuman | 12.000 | wedang-uwuh | |
| 15 | Air Mineral | Minuman | 5.000 | air-mineral | |
| 16 | French Fries | Snack | 15.000 | french-fries | frens frais |

## Restoran

| No | Nama | Kategori | Harga (Rp) | Aset | Ucapan TTS |
| --- | --- | --- | --- | --- | --- |
| 1 | Nasi Goreng Seafood | Makanan | 55.000 | nasi-goreng-seafood | |
| 2 | Fuyunghai | Makanan | 45.000 | fuyunghai | fu yung hai |
| 3 | Nasi Goreng Bebek | Makanan | 48.000 | nasi-goreng-bebek | |
| 4 | Capcay | Makanan | 40.000 | capcay | cap cay |
| 5 | Okonomiyaki | Snack | 35.000 | okonomiyaki | |
| 6 | Takoyaki | Snack | 30.000 | takoyaki | |
| 7 | Mie Goreng | Makanan | 35.000 | mie-goreng | |
| 8 | Bihun Goreng | Makanan | 35.000 | bihun-goreng | |
| 9 | King Crab | Makanan | 250.000 | king-crab | king kreb |
| 10 | Salmon Sashimi | Makanan | 85.000 | salmon-sashimi | |
| 11 | Sushi | Makanan | 65.000 | sushi | |
| 12 | Ramen | Makanan | 55.000 | ramen | |
| 13 | Roti Maryam Tisu | Snack | 28.000 | roti-maryam-tisu | |
| 14 | Dimsum | Snack | 38.000 | dimsum | dim sum |
| 15 | Air Mineral | Minuman | 8.000 | air-mineral | |
| 16 | Jus Apel | Minuman | 25.000 | jus-apel | |
| 17 | Jus Jeruk | Minuman | 25.000 | jus-jeruk | |
| 18 | Jus Mangga | Minuman | 25.000 | jus-mangga | |
| 19 | Americano | Minuman | 28.000 | americano | amerikano |
| 20 | Latte Art | Minuman | 35.000 | latte-art | late art |
| 21 | Matcha | Minuman | 35.000 | matcha | macha |
| 22 | Teh Melati | Minuman | 18.000 | teh-melati | |
| 23 | Smoothies | Minuman | 32.000 | smoothies | smudis |

## Minimarket

Menu Minimarket berupa barang belanjaan. Daftar ini diisi Claude sebagai usulan awal (maksimal 10), silakan diganti.

| No | Nama | Kategori | Harga (Rp) | Aset | Ucapan TTS |
| --- | --- | --- | --- | --- | --- |
| 1 | Mie Instan | Sembako | 3.500 | mie-instan | |
| 2 | Telur | Sembako | 28.000 | telur | |
| 3 | Beras | Sembako | 70.000 | beras | |
| 4 | Minyak Goreng | Sembako | 18.000 | minyak-goreng | |
| 5 | Roti Tawar | Snack | 16.000 | roti-tawar | |
| 6 | Keripik Kentang | Snack | 12.000 | keripik-kentang | |
| 7 | Coklat Batang | Snack | 10.000 | coklat-batang | |
| 8 | Susu Kotak | Minuman | 7.000 | susu-kotak | |
| 9 | Air Mineral | Minuman | 4.000 | air-mineral | |
| 10 | Teh Botol | Minuman | 6.000 | teh-botol | |
