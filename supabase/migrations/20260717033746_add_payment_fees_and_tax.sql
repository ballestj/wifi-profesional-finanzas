alter table visits drop column payment_method;

alter table transactions add column payment_method text; -- cash | sinpe | transfer | card
alter table transactions add column card_fee numeric(12,2); -- Credomatic commission (4.5% pre-Nov 2020, 2.5% after)
alter table transactions add column renta_withheld numeric(12,2); -- 2% income tax withholding, card payments only
alter table transactions add column iva_withheld numeric(12,2); -- 5.31% VAT withholding, card payments only
alter table transactions add column net_received numeric(12,2) generated always as (
  amount - coalesce(card_fee, 0) - coalesce(renta_withheld, 0) - coalesce(iva_withheld, 0)
) stored;
