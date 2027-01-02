// Bucle aritmetico: suma de (i*3)%7 en 1..=1_000_000.
fn main() {
    let mut total: i64 = 0;
    let mut i: i64 = 1;
    while i <= 1000000 {
        total += (i * 3) % 7;
        i += 1;
    }
    println!("loop={}", total);
}
