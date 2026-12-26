"""Restricted operator CLI. Confirm lawful settlement externally before activation."""
import argparse, json, commerce as c
p=argparse.ArgumentParser(); sub=p.add_subparsers(dest='action',required=True); sub.add_parser('requests'); a=sub.add_parser('activate');a.add_argument('request_id');a.add_argument('--reference',required=True);a.add_argument('--days',type=int,default=30);a.add_argument('--verified-settlement',action='store_true',required=True)
args=p.parse_args();c.init()
if args.action=='requests':
    with c.db() as conn: print(json.dumps([dict(r) for r in c.q(conn,'SELECT i.*,a.company,a.email FROM invoice_requests i JOIN accounts a ON a.id=i.account_id ORDER BY i.created DESC LIMIT 100').fetchall()],indent=2))
else:c.activate_invoice(args.request_id,args.reference,args.days); print('Verified manual subscription activated.')
