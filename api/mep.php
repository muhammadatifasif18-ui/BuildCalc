<?php
declare(strict_types=1);
/* Read-only manufacturer list monitor. Fixed HTTPS source allowlist; never trust client URLs. */
date_default_timezone_set('Asia/Karachi');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
const PAKPAGE='https://www.pakistancables.com/our-products/wires-cables/';
const APIPAGE='https://apipk.com/price-list';
const DURAP='https://duramax.pk/pprc-pipe-and-fittings/';
const DURAU='https://duramax.pk/dura-upvc-pipes-and-fittings/';
function allowed(string $url): bool {
 $a=parse_url($url);return ($a['scheme']??'')==='https'&&in_array(strtolower($a['host']??''),['pakistancables.com','www.pakistancables.com','apipk.com','www.apipk.com','duramax.pk','www.duramax.pk'],true)&&!isset($a['user'])&&!isset($a['pass'])&&!isset($a['port']);
}
function fetchSource(string $url): string {
 if(!allowed($url)||!function_exists('curl_init'))throw new RuntimeException('HTTPS source or PHP cURL unavailable');
 $body='';$ch=curl_init($url);
 curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>false,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>9,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_USERAGENT=>'BuildCalc/15 (public price list reader)',CURLOPT_WRITEFUNCTION=>function($c,$chunk)use(&$body){if(strlen($body)+strlen($chunk)>10000000)return 0;$body.=$chunk;return strlen($chunk);}]);
 $ok=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
 if(!$ok||$status!==200)throw new RuntimeException('Source unavailable (HTTP '.$status.')');return $body;
}
function htmlDoc(string $html): DOMDocument {
 if(!class_exists('DOMDocument'))throw new RuntimeException('PHP DOM required');
 $d=new DOMDocument();@$d->loadHTML($html,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING);return $d;
}
function pdfLink(string $page,string $html,string $pattern): string {
 $base=parse_url($page);$origin=$base['scheme'].'://'.$base['host'];
 foreach(htmlDoc($html)->getElementsByTagName('a') as $a){$href=trim($a->getAttribute('href'));if(strpos($href,'/')===0&&strpos($href,'//')!==0)$href=$origin.$href;
  if(allowed($href)&&parse_url($href,PHP_URL_HOST)===parse_url($page,PHP_URL_HOST)&&preg_match('~\.pdf(?:\?.*)?$~i',$href)&&preg_match($pattern,$a->textContent.' '.$href))return $href;
 }throw new RuntimeException('Price document link not recognized');
}
/* Optional pdftotext: open a fixed executable without shell interpolation. */
function pdfText(string $bytes): string {
 if(substr($bytes,0,5)!=='%PDF-'||!function_exists('proc_open'))throw new RuntimeException('PDF reader unavailable; review manufacturer list');
 $src=tempnam(sys_get_temp_dir(),'bcmep');$out=tempnam(sys_get_temp_dir(),'bctxt');file_put_contents($src,$bytes);
 try {
  $bin=getenv('BUILDCALC_PDFTOTEXT')?:'pdftotext';
  $proc=@proc_open([$bin,'-layout','-enc','UTF-8',$src,$out],[0=>['pipe','r'],1=>['file',PHP_OS_FAMILY==='Windows'?'NUL':'/dev/null','a'],2=>['file',PHP_OS_FAMILY==='Windows'?'NUL':'/dev/null','a']],$pipes);
  if(!is_resource($proc))throw new RuntimeException('Install pdftotext for automatic Pakistan Cables parsing');
  fclose($pipes[0]);if(proc_close($proc)!==0)throw new RuntimeException('PDF text extraction unavailable; review official list');
  $text=file_get_contents($out);if(!$text)throw new RuntimeException('PDF has no usable text');return $text;
 }finally{@unlink($src);@unlink($out);}
}
function parsePakistan(string $text,string $url): array {
 if(!preg_match('/Effective\s+date\s+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)[\x{2019}\x27\s]+(\d{4})/iu',$text,$m)||!preg_match('/90\s*meters\s*coil/i',$text)||!preg_match('/Un-Registered/i',$text))throw new RuntimeException('Price date or coil/tax header not recognized');
 $time=strtotime($m[1].' '.$m[2].' '.$m[3]);if(!$time)throw new RuntimeException('Invalid date');$date=date('Y-m-d',$time);if($date<'2026-10-01'||$date>date('Y-m-d'))throw new RuntimeException('Unrecognized effective date');
 $sizes=['w329'=>'3\s*/\s*\.029','w729'=>'7\s*/\s*\.029','w15'=>'1\.5\s*mm(?:²|2)\s+Stranded','w25'=>'2\.5\s*mm(?:²|2)\s+Stranded','w4'=>'4\s*mm(?:²|2)','w6'=>'6\s*mm(?:²|2)'];
 $out=[];
 foreach($sizes as $id=>$size){if(!preg_match('/^\h*'.$size.'\h+([0-9,]+)\h+([0-9,]+)(?:\h|$)/imu',$text,$p))throw new RuntimeException('Cable price rows not recognized; keep last verified rates');
  $a=(float)str_replace(',','',$p[1]);$b=(float)str_replace(',','',$p[2]);if($a<1000||$a>500000||$b<$a||$b/$a>1.08||$b/$a<1.015)throw new RuntimeException('Unexpected cable row values');
  $out[$id]=['rate'=>$b,'date'=>$date,'kind'=>'Official retail list','detail'=>'90 m coil · unregistered buyer price incl. tax','url'=>$url];
 }
 return $out;
}
$cache=sys_get_temp_dir().DIRECTORY_SEPARATOR.'buildcalc-mep-'.hash('sha256',__DIR__).'.json';
$old=json_decode((string)@file_get_contents($cache),true);if(!is_array($old))$old=[];
if(isset($old['checkedAt'])&&time()-(int)$old['checkedAt']<86400){echo json_encode($old,JSON_UNESCAPED_SLASHES);exit;}
$lock=fopen($cache.'.lock','c');if(!$lock||!flock($lock,LOCK_EX|LOCK_NB)){echo json_encode($old?:['status'=>'busy','prices'=>[],'sources'=>[]]);exit;}
try{
 $prices=$old['prices']??[];$sources=[];
 try{
  $link=pdfLink(PAKPAGE,fetchSource(PAKPAGE),'/retail\s*price\s*list|retail-price-list/i');
  $known='https://www.pakistancables.com/wp-content/uploads/Retail-Price-List-01.10.2026-For-Customers.pdf';
  try{
   $new=parsePakistan(pdfText(fetchSource($link)),$link);
   if(($new['w329']['date']??'')>=($prices['w329']['date']??'2026-10-01'))$prices=$new;
   $sources['Pakistan Cables']=['state'=>'updated','message'=>'Official PDF checked; effective '.$new['w329']['date'],'url'=>$link];
  }catch(Throwable $e){
   $same=$link===$known||(($old['sources']['Pakistan Cables']['url']??null)===$link&&$prices);
   $sources['Pakistan Cables']=['state'=>$same?'listed':'review','message'=>($same?'Published PDF link recognized; retained dated rates. ':'New/unreadable PDF; retained dated verified rates. ').$e->getMessage(),'url'=>$link];
  }
 }catch(Throwable $e){$sources['Pakistan Cables']=['state'=>'offline','message'=>$e->getMessage(),'url'=>PAKPAGE];}
 try{
  $d=htmlDoc(fetchSource(APIPAGE));$dates=[];foreach($d->getElementsByTagName('tr') as $r){$t=$r->textContent;if(preg_match('/\bActive\b/i',$t)&&preg_match('/\b(20\d{2}-\d{2}-\d{2})\b/',$t,$m))$dates[]=$m[1];}
  if(!$dates)throw new RuntimeException('Active list date not recognized');$latest=max($dates);
  $sources['API']=['state'=>$latest>'2026-07-27'?'review':'listed','message'=>$latest>'2026-07-27'?'New list detected ('.$latest.'); image prices need manual verification.':'Active list date '.$latest.'; dated item references retained','url'=>APIPAGE];
 }catch(Throwable $e){$sources['API']=['state'=>'offline','message'=>$e->getMessage(),'url'=>APIPAGE];}
 foreach([['Dura Max PPR-C',DURAP,'Dura-Max-Rate-List-PPRC-15-05-24.pdf'],['Dura Max uPVC',DURAU,'Dura-Max-U-PVC-Price-List-16-01-25-1.pdf.pdf']] as [$name,$page,$known]){
  try{$link=pdfLink($page,fetchSource($page),'/latest\s+prices|price\s+list|rate-list/i');$same=basename((string)parse_url($link,PHP_URL_PATH))===$known;$sources[$name]=['state'=>$same?'listed':'review','message'=>$same?'Published link unchanged (archived list; quote recommended)':'New PDF link detected; prices require manual review','url'=>$link];}catch(Throwable $e){$sources[$name]=['state'=>'offline','message'=>$e->getMessage(),'url'=>$page];}
 }
 $sources['Eagle']=['state'=>'quote','message'=>'No confirmed public price feed; local supplier quote required','url'=>'https://www.eaglecables.net/'];
 $sources['Master Pipe']=['state'=>'quote','message'=>'No confirmed public price feed; local supplier quote required','url'=>'https://master-pipe.com/'];
 $result=['status'=>'checked','checkedAt'=>time(),'prices'=>$prices,'sources'=>$sources];
 $tmp=$cache.'.'.getmypid().'.tmp';if(file_put_contents($tmp,json_encode($result,JSON_UNESCAPED_SLASHES))!==false)@rename($tmp,$cache);echo json_encode($result,JSON_UNESCAPED_SLASHES);
}finally{flock($lock,LOCK_UN);fclose($lock);}
