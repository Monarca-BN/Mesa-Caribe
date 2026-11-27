-- Guest readers only see published businesses. Signed-in vendors can also see their own drafts.
alter policy mc_merchants_public on public.mc_merchants to anon;
alter policy mc_merchants_member on public.mc_merchants using (
  is_published or exists (
    select 1 from public.mc_merchant_members member
    where member.merchant_id = mc_merchants.id and member.user_id = (select auth.uid())
  )
);

alter policy mc_products_public on public.mc_products to anon;
alter policy mc_products_member_read on public.mc_products using (
  (
    status <> 'paused' and exists (
      select 1 from public.mc_merchants merchant
      where merchant.id = mc_products.merchant_id and merchant.is_published
    )
  ) or exists (
    select 1 from public.mc_merchant_members member
    where member.merchant_id = mc_products.merchant_id and member.user_id = (select auth.uid())
  )
);
