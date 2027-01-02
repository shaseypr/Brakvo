// Parseo: convertir 600000 enteros a texto y de vuelta a entero.
fn main() {
    let mut total: i64 = 0;
    for i in 0..600000i64 {
        let s = ((i * 7919) % 1000000).to_string();
        let n: i64 = s.parse().unwrap();
        total += n;
    }
    println!("parse total={}", total);
}
