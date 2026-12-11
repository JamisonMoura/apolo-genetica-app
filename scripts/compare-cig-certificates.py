#!/usr/bin/env python3
"""Offline, read-only comparison of Unigen PDFs against a JSON snapshot.

Requires Python 3 and Poppler (pdftotext). Never connects to the database.
Example: python3 scripts/compare-cig-certificates.py --profiles snapshot.json /private/cigs/*.pdf > /private/comparison.json
Without --profiles, produces an extraction inventory only. Output is NOT a manual review.
Do not commit real certificates, snapshots or reports to Git.
"""
import argparse
import collections
import hashlib
import json
import pathlib
import re
import subprocess
import sys

MARKERS = ("Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38")
ROW = re.compile(r"\bLoco\s*:\s*((?:Oa\d+|Un\d+)(?:\s+(?:Oa\d+|Un\d+))*)\s+Alelos\s*:\s*(.*?)(?=\s+As informações\b|\s+Solicitante\b|$)", re.I)
PAIR = re.compile(r"(\d{1,3}|-)\s*/\s*(\d{1,3}|-)")
RING = re.compile(r"\bID\s*\(?anilha\)?\s*[:\-]?\s*(.*?)\s+(?=Nome\b|Data de Nasc\b|Informações\b)", re.I)

def suffix(ring):
    if not isinstance(ring, str):
        return None
    match = re.search(r"([0-9]{6})$", ring.strip())
    return match.group(1) if match else None

def parse_page(text):
    text = " ".join(text.split())
    rows, rings = ROW.findall(text), RING.findall(text)
    if len(rows) != 1 or len(rings) != 1 or not rings[0].strip():
        return None
    labels, row = rows[0]
    if labels.lower().split() != [m.lower() for m in MARKERS]:
        return None
    pairs = PAIR.findall(row)
    if len(pairs) != len(MARKERS) or PAIR.sub("", row).strip():
        return None
    if any(v != "-" and int(v) <= 0 for p in pairs for v in p):
        return None
    ring = rings[0].strip()
    # The printed barcode caption concatenates the allele tokens without separators.
    # This is only an internal consistency check, not barcode decoding or visual review.
    codes = set(re.findall(r"\*([0-9-]{20,})\*", text))
    expected_code = "".join(a + b for a, b in pairs)
    code_status = "not_found" if not codes else "match" if codes == {expected_code} else "mismatch"
    return {"ring": ring, "suffix": suffix(ring), "printed_code_status": code_status,
            "alleles": {m: ["" if v == "-" else v for v in p] for m,p in zip(MARKERS,pairs)}}

def extract(paths):
    records, files = [], []
    seen = set()
    for path in paths:
        path = pathlib.Path(path)
        sha = hashlib.sha256(path.read_bytes()).hexdigest()
        meta = {"file": path.name, "sha256": sha}
        files.append(meta)
        if sha in seen:
            meta["status"] = "duplicate_file"
            continue
        seen.add(sha)
        try:
            raw = subprocess.check_output(["pdftotext","-layout",str(path),"-"], stderr=subprocess.PIPE, timeout=120).decode("utf-8", "strict")
        except (OSError, subprocess.SubprocessError, UnicodeError) as exc:
            meta.update(status="extraction_error", error=type(exc).__name__)
            continue
        pages = raw.split("\f")
        if pages and pages[-1] == "":
            pages.pop()
        meta.update(status="extracted", pages=len(pages))
        for n, page in enumerate(pages,1):
            p = parse_page(page)
            records.append({"file":path.name,"sha256":sha,"page":n, **(p or {}), "extraction_status":"parsed" if p else "manual_read_required"})
    return files, records

def compare(records, profiles):
    certs, db = collections.defaultdict(list), collections.defaultdict(list)
    for c in records:
        if c.get("suffix"):
            certs[c["suffix"]].append(c)
    for p in profiles:
        if suffix(p.get("ring")):
            db[suffix(p["ring"])].append(p)
    output = []
    for c in records:
        s = c.get("suffix")
        result = {"file":c["file"], "page":c["page"],"sha256":c["sha256"],"ring":c.get("ring"),"suffix":s}
        result["printed_code_status"] = c.get("printed_code_status", "not_found")
        if c["extraction_status"] != "parsed":
            result["status"] = "manual_read_required"
        elif c.get("printed_code_status") == "mismatch":
            result["status"] = "printed_code_mismatch_manual_review_required"
        elif not s:
            result["status"] = "manual_ring_resolution_required"
        elif len(certs[s]) != 1 or len(db[s]) > 1:
            result["status"] = "collision_or_multiple_certificates"
        elif not db[s]:
            result["status"] = "certificate_without_profile"
        else:
            p = db[s][0]
            actual = p.get("alleles")
            diffs = []
            for m in MARKERS:
                a = actual.get(m) if isinstance(actual,dict) else None
                expected = c["alleles"][m]
                if not isinstance(a,list) or len(a)!=2 or not all(isinstance(v,str) for v in a) or sorted(a)!=sorted(expected):
                    diffs.append({"marker":m,"certificate":expected,"database":a})
            extra = sorted(set(actual)-set(MARKERS)) if isinstance(actual,dict) else []
            result.update(cig=p.get("cig"), differences=diffs, unexpected_markers=extra,
                          status="allele_difference" if diffs or extra else "15_pairs_match_text",
                          incomplete_certificate_markers=[m for m in MARKERS if "" in c["alleles"][m]])
        output.append(result)
    unmatched = [{"cig":p.get("cig"),"ring":p.get("ring"),"reason":"no_unique_certificate_suffix"} for p in profiles if not suffix(p.get("ring")) or len(certs[suffix(p.get("ring"))])!=1 or len(db[suffix(p.get("ring"))])!=1]
    return {"results":output, "counts":dict(collections.Counter(r["status"] for r in output)), "profiles_without_unique_certificate":unmatched}

def self_test():
    row = "Loco: "+" ".join(MARKERS)+" Alelos: "+" ".join(["10/20"]*14+["65/-"])+" As informações ID (anilha) SP AAA 000123 Nome Não informado"
    p = parse_page(row)
    assert p["suffix"]=="000123" and p["alleles"]["UN38"]==["65",""]
    expected_code = "1020"*14+"65-"
    assert p["printed_code_status"] == "not_found"
    assert parse_page(row+" *"+expected_code+"*")["printed_code_status"] == "match"
    assert parse_page(row+" *"+expected_code+"* *"+"1020"*14+"66-*")["printed_code_status"] == "mismatch"
    assert parse_page(row+row) is None
    assert parse_page(row.replace("UN38","UN39")) is None
    assert parse_page(row.replace("65/-","65/0")) is None
    assert suffix("JCG 07/08 123") is None
    assert suffix("SP AAA 000123 do Apolo") is None
    c = dict(p,file="synthetic.pdf",page=1,sha256="synthetic",extraction_status="parsed")
    profile = {"ring":"SP AAA 000123","cig":"synthetic","alleles":dict(p["alleles"])}
    assert compare([c],[profile])["counts"]=={"15_pairs_match_text":1}
    assert compare([dict(c,printed_code_status="mismatch")],[profile])["counts"]=={"printed_code_mismatch_manual_review_required":1}
    profile["alleles"]["UN38"]=["65","130"]
    assert compare([c],[profile])["counts"]=={"allele_difference":1}
    assert compare([c,c],[profile])["counts"]=={"collision_or_multiple_certificates":2}
    assert compare([c],[profile,profile])["counts"]=={"collision_or_multiple_certificates":1}
    assert compare([c],[])["counts"]=={"certificate_without_profile":1}
    assert compare([dict(c,suffix=None)],[profile])["counts"]=={"manual_ring_resolution_required":1}
    print("Offline certificate comparison: synthetic assertions passed")

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("pdfs",nargs="*")
    ap.add_argument("--profiles",type=pathlib.Path,help="JSON array of profile data objects (or rows with a data object)")
    ap.add_argument("--self-test",action="store_true")
    a = ap.parse_args()
    if a.self_test:
        self_test()
        return
    if not a.pdfs:
        ap.error("provide at least one PDF")
    files, records = extract(a.pdfs)
    out = {"files":files,"certificate_pages":len(records),"parsed_pages":sum(r["extraction_status"]=="parsed" for r in records),
           "strict_suffix_pages":sum(bool(r.get("suffix")) for r in records),"records":records,
           "printed_code_counts":dict(collections.Counter(r.get("printed_code_status", "unparsed") for r in records)),
           "manual_certificate_review_performed":False,"database_comparison_performed":False}
    if a.profiles:
        snapshot_bytes = a.profiles.read_bytes()
        snapshot = json.loads(snapshot_bytes.decode("utf-8"))
        if not isinstance(snapshot,list) or any(not isinstance(p,dict) for p in snapshot):
            ap.error("snapshot must be an array of objects")
        profiles = [p.get("data",p) for p in snapshot]
        if any(not isinstance(p,dict) for p in profiles):
            ap.error("each data field must be an object")
        out.update(comparison=compare(records,profiles), database_comparison_performed=True,
                   comparison_source="provided_offline_snapshot_not_verified_live_database",
                   snapshot_sha256=hashlib.sha256(snapshot_bytes).hexdigest(), snapshot_profile_count=len(profiles))
    json.dump(out,sys.stdout,ensure_ascii=False,indent=2)
    print()

if __name__=="__main__":
    main()
