// Official Odoo Community app icons (LGPL, from the Odoo 19 source tree).
import hrms from "@/assets/odoo/hrms.svg";
import accounting from "@/assets/odoo/accounting.svg";
import crm from "@/assets/odoo/crm.svg";
import sales from "@/assets/odoo/sales.svg";
import inventory from "@/assets/odoo/inventory.svg";
import purchase from "@/assets/odoo/purchase.svg";
import mrp from "@/assets/odoo/mrp.svg";

export const odooIcons = { hrms, accounting, crm, sales, inventory, purchase, mrp } as const;
export type OdooIcon = keyof typeof odooIcons;
