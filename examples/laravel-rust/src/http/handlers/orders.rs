use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::Serialize;

#[derive(Serialize)]
struct Order {
    id: u32,
    customer: &'static str,
    total: u32,
    paid: bool,
}

pub async fn index() -> Page {
    let customers = ["An Nguyen", "Binh Tran", "Chi Le"];
    let orders: Vec<Order> = (0..24)
        .map(|i| Order {
            id: 1040 + i,
            customer: customers[i as usize % 3],
            total: 120 + (i * 37) % 200,
            paid: i % 4 > 0,
        })
        .collect();

    head::merge(Head::new().title("Orders"));
    inertia::render("Orders", props! { orders })
}

#[laravel::input]
#[validate(anyone)]
pub struct StoreOrder {
    #[validate(required.message("Enter a name"), max_length(80))]
    name: String,
    city: Option<String>,
    day: Option<Date>,
    #[validate(between(1, 12))]
    guests: u8,
    note: Option<String>,
    #[serde(default)]
    news: bool,
}

pub async fn store(Valid(order): Valid<StoreOrder>) -> laravel::Result<Redirect> {
    tracing::info!(city = ?order.city, day = ?order.day, note = ?order.note, news = order.news, "order placed");
    inertia::flash("placed", format!("{}, {} guests", order.name, order.guests))?;

    Ok(Redirect::back())
}
