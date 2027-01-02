// Lista preasignada: llena 600000 celdas y luego las suma.
fn main() {
    let mut a = vec![0i64; 600000];
    for i in 0..600000usize {
        a[i] = ((i as i64) * (i as i64)) % 9973;
    }
    let mut total: i64 = 0;
    for i in 0..600000usize {
        total += a[i];
    }
    println!("arrays total={}", total);
}
