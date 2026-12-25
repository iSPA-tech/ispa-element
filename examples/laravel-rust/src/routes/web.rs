use laravel::prelude::*;

use crate::http::handlers::orders;

pub fn routes(route: &mut Router) {
    route.get("/", orders::index);
    route.post("/orders", orders::store);

    route.fallback(async || laravel::abort(404));
}
