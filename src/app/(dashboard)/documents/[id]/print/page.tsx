import { notFound } from "next/navigation"
import type { Metadata } from "next"
import Link from "next/link"
import { getDocument } from "@/actions/documents.actions"
import { PrintDocButton } from "@/components/documents/PrintDocButton"
import { DocScaler } from "@/components/documents/DocScaler"
import { bahtText, buildDocFilename } from "@/lib/utils"

function formatThaiDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("th-TH", { year: "numeric", month: "numeric", day: "numeric" })
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const doc = await getDocument(id)
  if (!doc) return {}
  return { title: buildDocFilename(doc) }
}

export default async function DocumentPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ auto?: string }>
}) {
  const { id } = await params
  const { auto } = await searchParams
  const doc = await getDocument(id)
  if (!doc) notFound()

  const titleMap: Record<string, string> = {
    quotation: "ใบเสนอราคา",
    invoice: "ใบส่งมอบงาน/ใบแจ้งหนี้",
    receipt: "ใบเสร็จรับเงิน",
  }
  const titleColorMap: Record<string, string> = {
    quotation: "text-[hsl(24,85%,50%)]",
    invoice: "text-blue-600",
    receipt: "text-green-600",
  }
  const title = titleMap[doc.doc_type] ?? doc.doc_type
  const titleColor = titleColorMap[doc.doc_type] ?? "text-[hsl(25,20%,10%)]"

  const remarkLines = (doc.doc_remarks ?? "").split("\n").filter(Boolean)
  const hasBank = doc.issuer_account_number || doc.issuer_bank_name
  const isQuotation = doc.doc_type === "quotation"
  const isInvoice = doc.doc_type === "invoice"
  const isReceipt = doc.doc_type === "receipt"
  const hasDiscount = (doc.discount_amount ?? 0) > 0
  const hasWht = doc.wht_rate > 0
  const isGrossup = doc.wht_rate < 0
  const afterDiscount = doc.subtotal - (doc.discount_amount ?? 0)
  const netTotal = isGrossup ? doc.total - doc.wht_amount : doc.total
  const displayTotal = isGrossup && isQuotation ? doc.total : netTotal

  return (
    <div className="min-h-screen bg-[hsl(35,30%,97%)] print:min-h-0 print:bg-white">
      {/* Controls — hidden on print */}
      <div className="print:hidden sticky top-0 z-10 bg-white border-b border-[hsl(35,20%,88%)] px-6 py-3 flex items-center justify-between gap-3">
        <Link href={`/documents/${id}`} className="text-sm text-[hsl(25,10%,50%)] hover:text-[hsl(25,20%,15%)] transition-colors">
          ← กลับ
        </Link>
        <PrintDocButton auto={auto === "1"} filename={buildDocFilename(doc)} />
      </div>

      {/* Document */}
      <div className="p-4 md:p-8 print:p-0">
        <DocScaler>
        <div
          className="doc-print-scale bg-white max-w-[794px] mx-auto shadow-sm print:shadow-none print:max-w-none print:w-full print:m-0 rounded-lg overflow-hidden print:overflow-visible print:rounded-none"
          style={{ fontFamily: "'Noto Sans Thai', 'Sarabun', sans-serif" }}
        >
          <div className="p-8 print:p-0">

            {/* Header: issuer left, title+number right */}
            <div className="flex justify-between items-start mb-6 print:mb-3">
              <div className="text-sm leading-relaxed">
                {doc.issuer_header_image_url && (
                  <div className="mb-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={doc.issuer_header_image_url} alt="Logo" className="max-h-14 max-w-[260px] object-contain" />
                  </div>
                )}
                <div className="font-bold text-base text-[hsl(25,20%,10%)]">{doc.issuer_name ?? "—"}</div>
                {doc.issuer_address && (
                  <div className="text-[hsl(25,10%,35%)] whitespace-pre-line mt-0.5 text-xs leading-snug">{doc.issuer_address}</div>
                )}
                {(doc.issuer_phone || doc.issuer_email) && (
                  <div className="text-[hsl(25,10%,35%)] text-xs mt-0.5">
                    {doc.issuer_phone && <>เบอร์โทรศัพท์ {doc.issuer_phone}</>}
                    {doc.issuer_phone && doc.issuer_email && "  "}
                    {doc.issuer_email && <>อีเมล {doc.issuer_email}</>}
                  </div>
                )}
                {doc.issuer_id_card && (
                  <div className="text-[hsl(25,10%,35%)] text-xs mt-0.5">เลขที่บัตรประชาชน {doc.issuer_id_card}</div>
                )}
              </div>

              <div className="text-right shrink-0 ml-4">
                <div className={`text-2xl font-black tracking-tight whitespace-nowrap ${titleColor}`}>{title}</div>
                <div className="mt-2 text-sm space-y-0.5">
                  <div className="flex justify-end gap-4 items-center">
                    <span className="text-[hsl(25,10%,45%)]">เลขที่</span>
                    <span className="font-semibold underline underline-offset-4 min-w-[6rem] text-right">{doc.doc_number}</span>
                  </div>
                  <div className="flex justify-end gap-4 items-center">
                    <span className="text-[hsl(25,10%,45%)]">วันที่</span>
                    <span className="font-semibold underline underline-offset-4 min-w-[6rem] text-right">{formatThaiDate(doc.doc_date)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer */}
            <div className="mb-5 print:mb-3 text-sm print:text-xs">
              <div className="flex gap-4">
                <span className="font-bold text-[hsl(25,20%,10%)] w-12 shrink-0">{isInvoice ? "ATTN:" : "เสนอ"}</span>
                <span className="font-bold text-[hsl(25,20%,10%)]">{doc.customer_name ?? "—"}</span>
              </div>
              {doc.customer_address && (
                <div className="flex gap-4 mt-0.5">
                  <span className="font-bold text-[hsl(25,20%,10%)] w-12 shrink-0">ที่อยู่</span>
                  <div className="text-[hsl(25,10%,35%)] text-xs leading-snug whitespace-pre-line">{doc.customer_address}</div>
                </div>
              )}
              {doc.customer_tax_id && (
                <div className="flex gap-4 mt-0.5">
                  <span className="font-bold text-[hsl(25,20%,10%)] shrink-0 text-xs">เลขประจำตัวผู้เสียภาษี</span>
                  <div className="text-xs text-[hsl(25,10%,45%)]">{doc.customer_tax_id}</div>
                </div>
              )}
            </div>

            {/* Platforms */}
            {doc.platforms && doc.platforms.length > 0 && (
              <div className="mb-4 print:mb-2 flex gap-4 text-sm print:text-xs">
                <span className="font-bold text-[hsl(25,20%,10%)] w-12 shrink-0">Platform</span>
                <span className="text-[hsl(25,10%,35%)]">
                  {doc.platforms.map(p => {
                    const labels: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", lemon8: "Lemon8", shopee: "Shopee" }
                    return labels[p] ?? p
                  }).join(", ")}
                </span>
              </div>
            )}

            {/* Items table */}
            <table className="w-full text-sm mb-1 border-collapse">
              <thead>
                <tr className="bg-[hsl(25,20%,15%)] text-white">
                  <th className="py-2 px-3 text-center text-xs font-semibold w-10">ลำดับ</th>
                  <th className="py-2 px-3 text-left text-xs font-semibold">รายการ</th>
                  <th className="py-2 px-3 text-center text-xs font-semibold w-16">หน่วย</th>
                  <th className="py-2 px-3 text-right text-xs font-semibold w-28">ราคา<br />ต่อหน่วย</th>
                  <th className="py-2 px-3 text-right text-xs font-semibold w-28">จำนวนเงิน</th>
                </tr>
              </thead>
              <tbody>
                {doc.document_items?.map((item, i) => (
                  <tr key={item.id} className="border-b border-[hsl(35,20%,88%)]">
                    <td className="py-1.5 print:py-1 px-3 text-center text-[hsl(25,10%,50%)]">{i + 1}</td>
                    <td className="py-1.5 print:py-1 px-3 whitespace-pre-line leading-snug">{item.description}</td>
                    <td className="py-1.5 print:py-1 px-3 text-center text-[hsl(25,10%,50%)]">{item.quantity}</td>
                    <td className="py-1.5 print:py-1 px-3 text-right text-[hsl(25,10%,40%)]">
                      {item.unit_price.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-1.5 print:py-1 px-3 text-right font-medium">
                      {item.amount.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
                {Array.from({ length: Math.max(0, 2 - (doc.document_items?.length ?? 0)) }).map((_, i) => (
                  <tr key={`empty-${i}`} className="border-b border-[hsl(35,20%,88%)]">
                    <td className="py-1.5 print:py-1 px-3">&nbsp;</td>
                    <td className="py-1.5 px-3" /><td className="py-1.5 px-3" /><td className="py-1.5 px-3" /><td className="py-1.5 px-3" />
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[hsl(25,20%,15%)]">
                  <td colSpan={3} className="py-2 px-3 text-sm">
                    <span className="font-bold">รวมทั้งสิ้น</span>{" "}
                    <span className="text-[hsl(25,10%,45%)]">({bahtText(displayTotal)})</span>
                  </td>
                  {(isInvoice || isReceipt) ? (
                    <td colSpan={2} className="p-0 align-top">
                      <table className="w-full text-xs border-collapse">
                        <tbody>
                          <tr>
                            <td className="py-1 px-3 text-[hsl(25,10%,45%)] border-b border-[hsl(35,20%,88%)]">รวม</td>
                            <td className="py-1 px-3 text-right border-b border-[hsl(35,20%,88%)]">{doc.subtotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                          </tr>
                          {hasDiscount && (
                            <tr>
                              <td className="py-1 px-3 text-[hsl(25,10%,45%)] border-b border-[hsl(35,20%,88%)]">ส่วนลด {doc.discount_type === "%" ? `${doc.discount_value}%` : ""}</td>
                              <td className="py-1 px-3 text-right text-red-600 border-b border-[hsl(35,20%,88%)]">-{(doc.discount_amount ?? 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                            </tr>
                          )}
                          {hasDiscount && (
                            <tr>
                              <td className="py-1 px-3 text-[hsl(25,10%,45%)] border-b border-[hsl(35,20%,88%)]">ราคาหลังหักส่วนลด</td>
                              <td className="py-1 px-3 text-right border-b border-[hsl(35,20%,88%)]">{afterDiscount.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                            </tr>
                          )}
                          {(hasWht || isGrossup) && (
                            <tr>
                              <td className="py-1 px-3 text-[hsl(25,10%,45%)] border-b border-[hsl(35,20%,88%)]">หักภาษี ณ ที่จ่าย 3%</td>
                              <td className="py-1 px-3 text-right border-b border-[hsl(35,20%,88%)]">{doc.wht_amount.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                            </tr>
                          )}
                          <tr className="bg-[hsl(195,60%,88%)]">
                            <td className="py-1.5 px-3 font-bold text-[hsl(25,20%,10%)]">จำนวนเงินทั้งสิ้น</td>
                            <td className="py-1.5 px-3 text-right font-bold text-[hsl(25,20%,10%)]">{displayTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  ) : (
                    <>
                      <td className="py-2 px-3 text-right text-xs text-[hsl(25,10%,45%)]">
                        {hasDiscount && <><span>ส่วนลด {doc.discount_type === "%" ? `${doc.discount_value}%` : ""}</span><br /></>}
                        {hasWht && <span>หัก ณ ที่จ่าย 3%</span>}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {hasDiscount && (
                          <>
                            <div className="text-[hsl(25,10%,40%)] text-xs">{doc.subtotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</div>
                            <div className="text-red-600 text-xs">-{(doc.discount_amount ?? 0).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</div>
                          </>
                        )}
                        {hasWht && <div className="text-red-600 text-xs">-{doc.wht_amount.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</div>}
                        <div className="font-bold text-base border-t border-[hsl(25,20%,20%)] mt-1 pt-1">
                          {displayTotal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              </tfoot>
            </table>

            {/* Remarks */}
            {(remarkLines.length > 0 || doc.payment_terms || hasBank) && (
              <div className="mt-4 print:mt-2 text-xs print:text-[9px] text-[hsl(25,10%,30%)] space-y-2 print:space-y-2 print:break-inside-avoid print:leading-relaxed">
                {remarkLines.length > 0 && (
                  <div>
                    <div className="font-bold text-[hsl(25,20%,15%)]">หมายเหตุ :</div>
                    <ul className="mt-0.5 space-y-0.5 print:space-y-1">
                      {remarkLines.map((line, i) => <li key={i} className="flex gap-1.5"><span>●</span><span>{line}</span></li>)}
                    </ul>
                  </div>
                )}
                {doc.payment_terms && (
                  <div>
                    <div className="font-bold text-[hsl(25,20%,15%)]">เงื่อนไขการชำระเงิน :</div>
                    {doc.payment_terms.split("\n").filter(Boolean).map((line, i) => <div key={i} className="mt-0.5 print:mt-1">● {line}</div>)}
                  </div>
                )}
                {hasBank && (
                  <div>
                    <div className="font-bold text-[hsl(25,20%,15%)]">ข้อมูลการชำระเงิน :</div>
                    <div className="mt-0.5">
                      {doc.issuer_bank_name && <>ธนาคาร {doc.issuer_bank_name}</>}
                      {doc.issuer_bank_branch && <>{" "}สาขา {doc.issuer_bank_branch}</>}
                    </div>
                    {doc.issuer_account_number && <div>เลขที่บัญชี: {doc.issuer_account_number}</div>}
                    {doc.issuer_account_name && <div>ชื่อบัญชี: {doc.issuer_account_name}</div>}
                    {isInvoice && doc.issuer_phone && <div>เบอร์ติดต่อ {doc.issuer_phone}</div>}
                  </div>
                )}
              </div>
            )}

            {isInvoice && (
              <div className="mt-3 text-xs font-semibold text-[hsl(25,20%,15%)]">
                ได้รับงานตามรายการข้างต้นไว้โดยถูกต้องและเรียบร้อย
              </div>
            )}

            {/* Signature */}
            <div className="mt-4 print:mt-5 grid grid-cols-2 gap-4 print:gap-3 print:break-inside-avoid">
              <div className="border border-[hsl(35,20%,80%)] rounded p-3 print:p-2 text-xs print:text-[9px] text-center space-y-2 print:space-y-1">
                <div className="font-bold text-[hsl(25,20%,15%)] text-left">
                  {isInvoice ? "ผู้รับงาน" : (isQuotation ? "ลูกค้า/ผู้อนุมัติ" : "ผู้จ่ายเงิน")}
                </div>
                <div className="h-8 print:h-5" />
                <div className="border-b border-[hsl(25,20%,40%)] mx-4" />
                <div className="text-[hsl(25,10%,45%)]">(........................................................)</div>
                <div className="text-[hsl(25,10%,45%)]">วันที่...... /...... /......</div>
              </div>
              <div className="border border-[hsl(35,20%,80%)] rounded p-3 print:p-2 text-xs print:text-[9px] text-center space-y-1.5 print:space-y-1">
                <div className="font-bold text-[hsl(25,20%,15%)] text-left">
                  {isInvoice ? "ผู้ส่งงาน" : (isQuotation ? "ผู้เสนอราคา" : "ผู้รับเงิน")}
                </div>
                <div className="flex items-end justify-center h-10 print:h-6">
                  {doc.issuer_signature_url
                    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={doc.issuer_signature_url} alt="ลายเซ็น" className="max-h-9 max-w-[140px] object-contain" />
                    : <div className="h-8" />
                  }
                </div>
                <div className="border-b border-[hsl(25,20%,40%)] mx-4" />
                <div className="text-[hsl(25,10%,35%)] font-medium">({doc.issuer_name})</div>
                <div className="text-[hsl(25,10%,45%)]">วันที่ {formatThaiDate(doc.doc_date)}</div>
              </div>
            </div>

            {isQuotation && (doc.issuer_contact_line || doc.issuer_email) && (
              <div className="mt-4 print:mt-2 text-xs print:text-[9px] text-[hsl(25,10%,40%)] print:break-inside-avoid">
                {doc.issuer_contact_line
                  ? <>ยืนยันใบเสนอราคา : โอนเงินและส่ง Line ยืนยันที่{" "}<span className="font-semibold text-[hsl(25,20%,15%)]">{doc.issuer_contact_line}</span></>
                  : <>ยืนยันใบเสนอราคา : โอนเงินและส่งเมลยืนยันที่{" "}<a href={`mailto:${doc.issuer_email}`} className="underline text-[hsl(24,85%,50%)]">{doc.issuer_email}</a></>
                }
              </div>
            )}

          </div>
        </div>
        </DocScaler>
      </div>
    </div>
  )
}
