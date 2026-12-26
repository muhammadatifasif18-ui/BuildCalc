<?php
declare(strict_types=1);
/* Read-only, same-origin feed. No caller-supplied URLs or price values. */
date_default_timezone_set('Asia/Karachi');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$seed=json_decode(file_get_contents(__DIR__.'/../data/seed.json'),true,512,JSON_THROW_ON_ERROR);
$cache=sys_get_temp_dir().DIRECTORY_SEPARATOR.'buildcalc-pbs-'.hash('sha256',__DIR__).'.json';
function getOfficial(string $url): string {
 if(!preg_match('~^https://(?:www\.)?pbs\.gov\.pk/~i',$url)) throw new RuntimeException('Unexpected source URL');
 if(!function_exists('curl_init')) throw new RuntimeException('PHP cURL extension required');
 $ch=curl_init($url); $body='';
 curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>false,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>12,CURLOPT_USERAGENT=>'BuildCalc/7 (public statistics reader)',CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_WRITEFUNCTION=>function($ch,$chunk)use(&$body){if(strlen($body)+strlen($chunk)>15000000)return 0;$body.=$chunk;return strlen($chunk);}]);
 $ok=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
 if(!$ok||$status!==200)throw new RuntimeException('Official source unavailable (HTTP '.$status.')');
 return $body;
}
function dateFromLink(string $s): ?string {
 if(!preg_match('~weekly-sensitive-price-indicator-spi-for-the-week-ended-on-(\d{2})-(\d{2})-(\d{4})~i',$s,$m))return null;
 return checkdate((int)$m[2],(int)$m[1],(int)$m[3])?$m[3].'-'.$m[2].'-'.$m[1]:null;
}
function links(string $html): array {
 if(!class_exists('DOMDocument'))throw new RuntimeException('PHP DOM extension required');
 $d=new DOMDocument();@$d->loadHTML($html,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING);
 $out=[];foreach($d->getElementsByTagName('a') as $a){$u=trim($a->getAttribute('href'));if(strpos($u,'/')===0&&strpos($u,'//')!==0)$u='https://www.pbs.gov.pk'.$u;$out[]=['url'=>$u,'text'=>trim($a->textContent)];}return $out;
}
function workbookRows(string $bytes): array {
 if(!class_exists('ZipArchive')||!function_exists('simplexml_load_string'))throw new RuntimeException('Enable PHP zip and SimpleXML extensions');
 $tmp=tempnam(sys_get_temp_dir(),'bcxlsx');file_put_contents($tmp,$bytes);$z=new ZipArchive();
 try {
 if($z->open($tmp)!==true)throw new RuntimeException('Annexure not a supported XLSX');
 $parse=function($s){if(!$s||strlen($s)>20000000||stripos($s,'<!DOCTYPE')!==false)throw new RuntimeException('Invalid worksheet');$x=simplexml_load_string($s,'SimpleXMLElement',LIBXML_NONET);if(!$x)throw new RuntimeException('Invalid worksheet XML');return $x;};
 $shared=[];$raw=$z->getFromName('xl/sharedStrings.xml');if($raw!==false){$xml=$parse($raw);foreach($xml->children() as $si){$str='';foreach($si->xpath('.//*[local-name()="t"]') as $t)$str.=(string)$t;$shared[]=$str;}}
 $sheets=[];for($i=0;$i<$z->numFiles;$i++){$name=$z->getNameIndex($i);if(!preg_match('~^xl/worksheets/sheet\d+\.xml$~',$name))continue;$rows=[];$xml=$parse($z->getFromName($name));foreach($xml->xpath('//*[local-name()="row"]') as $row){$cells=[];foreach($row->children() as $c){$a=$c->attributes();$ref=(string)$a['r'];$col=preg_replace('/\d/','',$ref);$type=(string)$a['t'];$v=(string)$c->v;if($type==='s')$v=$shared[(int)$v]??'';if($type==='inlineStr'){$v='';foreach($c->xpath('.//*[local-name()="t"]') as $t)$v.=(string)$t;}$cells[$col]=trim($v);}if($cells)$rows[]=$cells;}$sheets[]=$rows;}
 return $sheets;
 }finally{$z->close();@unlink($tmp);}
}
function parseCement(array $sheets,array $cities): array {
 // Accept only a row explicitly identifying cement and 50 kg, with same-sheet city headers.
 $norm=function($s){return strtolower(preg_replace('/[^a-z0-9]/i','',$s));};
 $expected=[];foreach($cities as $city)$expected[$norm($city)]=$city;
 foreach($sheets as $rows){$headers=[];$nationalCol=null;foreach($rows as $row){
 foreach($row as $col=>$v){$n=$norm($v);if(isset($expected[$n]))$headers[$col]=$expected[$n];if(in_array($n,['average','nationalaverage','pakistan','overallaverage','combinedaverage'],true))$nationalCol=$col;}
 if(count(array_unique($headers))!==count($expected))continue;
 $description=implode(' ',$row);
 if(!preg_match('/cement/i',$description)||!preg_match('/50\s*(?:kg|k\.g)/i',$description))continue;
 $rates=[];foreach($headers as $col=>$city){$v=str_replace(',','',$row[$col]??'');if(!is_numeric($v)||(float)$v<300||(float)$v>10000){$rates=[];break;}$rates[$city]=(float)$v;}
 if(count($rates)!==count($expected))continue;
 $national=$nationalCol!==null?str_replace(',','',$row[$nationalCol]??''):'';
 return ['cities'=>$rates,'national'=>is_numeric($national)&&(float)$national>=300&&(float)$national<=10000?(float)$national:null];
 }}throw new RuntimeException('Cement row or city headers not confidently recognized; kept previous rates');
}
function refresh(array $old): array {
 $newest=null;$release=null;
 foreach(['https://www.pbs.gov.pk/price-statistics/','https://www.pbs.gov.pk/author/blog-sit/'] as $url){
 try{foreach(links(getOfficial($url)) as $a){$d=dateFromLink($a['url']);if($d&&$d<=date('Y-m-d')&&(!$newest||$d>$newest)){$newest=$d;$release=$a['url'];}}}catch(Throwable $e){continue;}
 }
 if(!$newest)throw new RuntimeException('Could not identify latest official release');
 if($newest<=$old['date'])return $old;
 $excel=null;foreach(links(getOfficial($release)) as $a){if(preg_match('/\.xlsx(?:\?.*)?$/i',$a['url'])&&preg_match('/annex/i',$a['text'].' '.$a['url'])){$excel=$a['url'];break;}}
 if(!$excel)throw new RuntimeException('No supported official XLSX annexure found');
 $parsed=parseCement(workbookRows(getOfficial($excel)),array_keys($old['cities']));
 return array_merge($old,['previousDate'=>$old['date'],'previousNational'=>$old['national'],'date'=>$newest,'source'=>$release,'cities'=>$parsed['cities'],'national'=>$parsed['national']]);
}
$old=$seed;$cached=@file_get_contents($cache);if($cached){$item=json_decode($cached,true);if(is_array($item)&&isset($item['data']['date'],$item['checkedAt'])&&$item['data']['date']>=$seed['date'])$old=$item['data'];if(isset($item['checkedAt'])&&time()-(int)$item['checkedAt']<3600){echo json_encode($item,JSON_UNESCAPED_SLASHES);exit;}}
$lock=fopen($cache.'.lock','c');if(!$lock||!flock($lock,LOCK_EX|LOCK_NB)){echo json_encode(['data'=>$old,'checkedAt'=>null,'status'=>'busy','message'=>'Rate check already in progress']);exit;}
try{
 $data=$old;$status='checked';$message='Latest discovered PBS release checked. Market dealer references remain dated.';
 try{$data=refresh($old);}catch(Throwable $e){$status='offline';$message=$e->getMessage();}
 $result=['data'=>$data,'checkedAt'=>time(),'status'=>$status,'message'=>$message];
 $tmp=$cache.'.'.getmypid().'.tmp';if(file_put_contents($tmp,json_encode($result,JSON_UNESCAPED_SLASHES))!==false)rename($tmp,$cache);
 echo json_encode($result,JSON_UNESCAPED_SLASHES);
}finally{flock($lock,LOCK_UN);fclose($lock);}
