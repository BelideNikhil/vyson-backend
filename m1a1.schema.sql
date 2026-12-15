create table IF not exists urls(
    id serial primary key,
    original_url text not null,
    shortend_url text unique not null,
    created_at timestamp default now()
);  