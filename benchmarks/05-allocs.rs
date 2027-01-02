// Asignaciones: 400000 mapas pequenos de dos claves, sumando sus campos.
use std::collections::HashMap;

fn main() {
    let mut total: i64 = 0;
    for i in 0..400000i64 {
        let mut m: HashMap<&str, i64> = HashMap::new();
        m.insert("a", i);
        m.insert("b", i * 2);
        total += m["a"] + m["b"];
    }
    println!("allocs total={}", total);
}
