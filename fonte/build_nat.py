import json, glob, collections
LGC = {'arg':'Argentina','aut':'Austria','bel':'Belgium','bol':'Bolivia','bra':'Brazil','chi':'Chile','col':'Colombia','den':'Denmark','ecu':'Ecuador','eng':'England','esp':'Spain','fra':'France','ger':'Germany','gre':'Greece','ita':'Italy','jpn':'Japan','ksa':'Saudi Arabia','mex':'Mexico','ned':'Netherlands','par':'Paraguay','per':'Peru','por':'Portugal','sco':'Scotland','sui':'Switzerland','tur':'Türkiye','uru':'Uruguay','usa':'USA','ven':'Venezuela'}
# código, nome em português, confederação, cores
NT = {
 'Brazil':('BRA','Brasil','CONMEBOL','#f7d117','#0b8c3c'),'Argentina':('ARG','Argentina','CONMEBOL','#75aadb','#ffffff'),'Uruguay':('URU','Uruguai','CONMEBOL','#5ca8e0','#000000'),
 'Colombia':('COL','Colômbia','CONMEBOL','#fcd116','#003893'),'Ecuador':('ECU','Equador','CONMEBOL','#ffdd00','#034ea2'),'Chile':('CHI','Chile','CONMEBOL','#d52b1e','#0039a6'),
 'Paraguay':('PAR','Paraguai','CONMEBOL','#d52b1e','#ffffff'),'Peru':('PER','Peru','CONMEBOL','#ffffff','#d91023'),'Bolivia':('BOL','Bolívia','CONMEBOL','#007934','#ffffff'),'Venezuela':('VEN','Venezuela','CONMEBOL','#7a1e2e','#ffffff'),
 'Spain':('ESP','Espanha','UEFA','#c60b1e','#ffc400'),'France':('FRA','França','UEFA','#0055a4','#ffffff'),'Italy':('ITA','Itália','UEFA','#0066b3','#ffffff'),'Germany':('GER','Alemanha','UEFA','#ffffff','#000000'),
 'England':('ENG','Inglaterra','UEFA','#ffffff','#cf142b'),'Netherlands':('NED','Holanda','UEFA','#ff6c00','#ffffff'),'Belgium':('BEL','Bélgica','UEFA','#e30613','#000000'),'Portugal':('POR','Portugal','UEFA','#c8102e','#006600'),
 'Denmark':('DEN','Dinamarca','UEFA','#c60c30','#ffffff'),'Türkiye':('TUR','Turquia','UEFA','#e30a17','#ffffff'),'Switzerland':('SUI','Suíça','UEFA','#d52b1e','#ffffff'),'Austria':('AUT','Áustria','UEFA','#ed2939','#ffffff'),
 'Greece':('GRE','Grécia','UEFA','#0d5eaf','#ffffff'),'Scotland':('SCO','Escócia','UEFA','#003c82','#ffffff'),'Sweden':('SWE','Suécia','UEFA','#fecc00','#006aa7'),'Croatia':('CRO','Croácia','UEFA','#ff0000','#ffffff'),
 'Norway':('NOR','Noruega','UEFA','#ba0c2f','#ffffff'),'Serbia':('SRB','Sérvia','UEFA','#c6363c','#ffffff'),'Poland':('POL','Polônia','UEFA','#ffffff','#dc143c'),'Wales':('WAL','País de Gales','UEFA','#c8102e','#ffffff'),
 'Republic of Ireland':('IRL','Irlanda','UEFA','#169b62','#ffffff'),'Kosovo':('KVX','Kosovo','UEFA','#244aa5','#ffffff'),'Iceland':('ISL','Islândia','UEFA','#02529c','#ffffff'),'Romania':('ROU','Romênia','UEFA','#fcd116','#002b7f'),
 'Albania':('ALB','Albânia','UEFA','#e41e20','#000000'),'Ukraine':('UKR','Ucrânia','UEFA','#ffd500','#005bbb'),'Hungary':('HUN','Hungria','UEFA','#ce2939','#ffffff'),'Finland':('FIN','Finlândia','UEFA','#ffffff','#003580'),
 'Czechia':('CZE','Tchéquia','UEFA','#d7141a','#ffffff'),'Slovenia':('SVN','Eslovênia','UEFA','#ffffff','#005da4'),'Georgia':('GEO','Geórgia','UEFA','#ffffff','#ff0000'),'Bosnia and Herzegovina':('BIH','Bósnia','UEFA','#002395','#fecb00'),
 'Slovakia':('SVK','Eslováquia','UEFA','#ffffff','#0b4ea2'),'Israel':('ISR','Israel','UEFA','#ffffff','#0038b8'),'Northern Ireland':('NIR','Irlanda do Norte','UEFA','#00843d','#ffffff'),
 'Japan':('JPN','Japão','AFC','#000555','#ffffff'),'Saudi Arabia':('KSA','Arábia Saudita','AFC','#006c35','#ffffff'),'Australia':('AUS','Austrália','AFC','#ffcd00','#00843d'),'South Korea':('KOR','Coreia do Sul','AFC','#c60c30','#000000'),
 'USA':('USA','Estados Unidos','CONCACAF','#ffffff','#002868'),'Mexico':('MEX','México','CONCACAF','#006847','#ffffff'),'Canada':('CAN','Canadá','CONCACAF','#ff0000','#ffffff'),'Panama':('PAN','Panamá','CONCACAF','#da121a','#ffffff'),'Jamaica':('JAM','Jamaica','CONCACAF','#fed100','#009b3a'),'Suriname':('SUR','Suriname','CONCACAF','#377e3f','#ffffff'),
 'Morocco':('MAR','Marrocos','CAF','#c1272d','#006233'),'Senegal':('SEN','Senegal','CAF','#ffffff','#00853f'),'Nigeria':('NGA','Nigéria','CAF','#008751','#ffffff'),'Ghana':('GHA','Gana','CAF','#ffffff','#000000'),
 'Mali':('MLI','Mali','CAF','#14b53a','#fcd116'),'Cameroon':('CMR','Camarões','CAF','#007a5e','#ce1126'),'Algeria':('ALG','Argélia','CAF','#ffffff','#006233'),'Ivory Coast':('CIV','Costa do Marfim','CAF','#f77f00','#ffffff'),
 'Guinea':('GUI','Guiné','CAF','#ce1126','#fcd116'),'Gambia':('GAM','Gâmbia','CAF','#ce1126','#0c1c8c'),'Tunisia':('TUN','Tunísia','CAF','#e70013','#ffffff'),'Congo DR':('COD','RD Congo','CAF','#007fff','#ce1021'),
 'Burkina Faso':('BFA','Burkina Faso','CAF','#009e49','#ef2b2d'),'Angola':('ANG','Angola','CAF','#cc092f','#000000'),'Guinea-Bissau':('GNB','Guiné-Bissau','CAF','#ce1126','#fcd116'),
}
natx = {}; cnt = collections.Counter()
for f in glob.glob('world/raw2/*_*.json'):
    lg = f.split('/')[-1].split('.')[0]
    if lg not in LGC: continue
    d = json.load(open(f))
    for p in d['p']:
        nat = p[4]
        if not nat or nat not in NT: 
            if nat and nat != LGC[lg]: natx[p[0]] = '-'   # país sem seleção no jogo
            continue
        cnt[nat] += 1
        if nat != LGC[lg]: natx[p[0]] = NT[nat][0]
out = 'const NATX = ' + json.dumps(natx, ensure_ascii=False, separators=(',', ':')) + ';\n'
out += 'const NT_LIST = ' + json.dumps([[v[0], v[1], v[2], v[3], v[4]] for k, v in NT.items()], ensure_ascii=False, separators=(',', ':')) + ';\n'
open('nat.js', 'w').write(out)
print('exceções', len(natx), 'bytes', len(out))
