// Concatenacion de texto: 20000 vueltas acumulando una linea interpolada.
fn main() {
    let mut s = String::new();
    for i in 0..20000 {
        s = s + "linea " + &i.to_string() + "\n";
    }
    println!("strings largo={}", s.len());
}
