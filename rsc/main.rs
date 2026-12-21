fn main() {
    let txt = std::fs::read("a.ts").unwrap();
    println!("{:?}", txt);
}
