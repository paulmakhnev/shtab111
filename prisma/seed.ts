import { PrismaClient, Role, TaskStatus, Priority, ReviewDecision, ObjectStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

function daysFromNow(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d
}

async function main() {
  console.log('🌱 Запуск seed...')

  await prisma.taskReview.deleteMany()
  await prisma.taskComment.deleteMany()
  await prisma.taskAttachment.deleteMany()
  await prisma.task.deleteMany()
  await prisma.workBlock.deleteMany()
  await prisma.weeklyReport.deleteMany()
  await prisma.object.deleteMany()
  await prisma.user.deleteMany()

  const hash = (pw: string) => bcrypt.hashSync(pw, 10)

  // ─── USERS ───────────────────────────────────────────────
  const admin = await prisma.user.create({ data: { email: 'admin@shtab.ru', name: 'Администратор', passwordHash: hash('admin123'), role: Role.ADMIN, position: 'Системный администратор' } })
  const manager = await prisma.user.create({ data: { email: 'ivanov@shtab.ru', name: 'Иванов Дмитрий Сергеевич', passwordHash: hash('manager123'), role: Role.MANAGER, position: 'Руководитель проектов', phone: '+7 903 000-00-01' } })
  const reviewer = await prisma.user.create({ data: { email: 'petrov@shtab.ru', name: 'Петров Алексей Николаевич', passwordHash: hash('reviewer123'), role: Role.REVIEWER, position: 'Старший проверяющий', phone: '+7 903 000-00-02' } })
  const emp1 = await prisma.user.create({ data: { email: 'sidorov@shtab.ru', name: 'Сидоров Иван Петрович', passwordHash: hash('emp123'), role: Role.EMPLOYEE, position: 'Инженер ПТО', phone: '+7 903 000-00-03' } })
  const emp2 = await prisma.user.create({ data: { email: 'kozlov@shtab.ru', name: 'Козлов Михаил Андреевич', passwordHash: hash('emp123'), role: Role.EMPLOYEE, position: 'Прораб', phone: '+7 903 000-00-04' } })
  const emp3 = await prisma.user.create({ data: { email: 'morozova@shtab.ru', name: 'Морозова Елена Викторовна', passwordHash: hash('emp123'), role: Role.EMPLOYEE, position: 'Менеджер объекта', phone: '+7 903 000-00-05' } })

  console.log('✅ Пользователи созданы')

  // ─── OBJECT 1: КИРОВ ──────────────────────────────────────
  const objKirov = await prisma.object.create({
    data: { name: 'Киров', address: 'ул. Ленина, 45', city: 'Киров', status: ObjectStatus.IN_PROGRESS, deadline: daysFromNow(21), description: 'Торговый центр. Финальный этап отделки и сдачи.' }
  })

  const blocks_kirov = await Promise.all([
    prisma.workBlock.create({ data: { objectId: objKirov.id, name: 'Отделка фасада', order: 1 } }),
    prisma.workBlock.create({ data: { objectId: objKirov.id, name: 'Внутренние отделочные работы', order: 2 } }),
    prisma.workBlock.create({ data: { objectId: objKirov.id, name: 'Инженерные системы', order: 3 } }),
    prisma.workBlock.create({ data: { objectId: objKirov.id, name: 'Благоустройство территории', order: 4 } }),
    prisma.workBlock.create({ data: { objectId: objKirov.id, name: 'Документация и приёмка', order: 5 } }),
  ])

  const [bkFasad, bkInner, bkEng, bkBlago, bkDocs] = blocks_kirov

  // Tasks for Kirov
  const kTask1 = await prisma.task.create({ data: { workBlockId: bkFasad.id, title: 'Монтаж навесного вентилируемого фасада', status: TaskStatus.ACCEPTED, priority: Priority.HIGH, deadline: daysAgo(5), assigneeId: emp1.id, contractor: 'ООО «ФасадСтрой»' } })
  const kTask2 = await prisma.task.create({ data: { workBlockId: bkFasad.id, title: 'Герметизация межпанельных швов', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, deadline: daysFromNow(3), assigneeId: emp2.id, contractor: 'ООО «ФасадСтрой»' } })
  const kTask3 = await prisma.task.create({ data: { workBlockId: bkFasad.id, title: 'Установка водосточной системы', status: TaskStatus.OVERDUE, priority: Priority.MEDIUM, deadline: daysAgo(4), assigneeId: emp2.id, contractor: 'ИП Жуков К.В.', overdueSince: daysAgo(4) } })
  const kTask4 = await prisma.task.create({ data: { workBlockId: bkInner.id, title: 'Финишная отделка стен торговых залов', status: TaskStatus.READY_FOR_REVIEW, priority: Priority.HIGH, deadline: daysFromNow(2), assigneeId: emp1.id, contractor: 'ООО «ОтделкаПро»' } })
  const kTask5 = await prisma.task.create({ data: { workBlockId: bkInner.id, title: 'Укладка напольного покрытия (1 этаж)', status: TaskStatus.ACCEPTED, priority: Priority.HIGH, deadline: daysAgo(8), assigneeId: emp1.id, contractor: 'ООО «ОтделкаПро»' } })
  const kTask6 = await prisma.task.create({ data: { workBlockId: bkInner.id, title: 'Укладка напольного покрытия (2 этаж)', status: TaskStatus.RETURNED, priority: Priority.HIGH, deadline: daysFromNow(5), returnedAt: daysAgo(2), returnDeadline: daysFromNow(5), assigneeId: emp2.id, contractor: 'ООО «ОтделкаПро»' } })
  const kTask7 = await prisma.task.create({ data: { workBlockId: bkEng.id, title: 'Пусконаладка системы вентиляции', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(7), assigneeId: emp1.id, contractor: 'ООО «КлиматТех»' } })
  const kTask8 = await prisma.task.create({ data: { workBlockId: bkEng.id, title: 'Монтаж пожарной сигнализации', status: TaskStatus.ACCEPTED, priority: Priority.CRITICAL, deadline: daysAgo(10), assigneeId: emp2.id, contractor: 'ООО «БезопасностьПлюс»' } })
  const kTask9 = await prisma.task.create({ data: { workBlockId: bkBlago.id, title: 'Асфальтирование парковки', status: TaskStatus.NOT_STARTED, priority: Priority.MEDIUM, deadline: daysFromNow(14), assigneeId: emp3.id, contractor: 'ОАО «ДорСтрой»' } })
  const kTask10 = await prisma.task.create({ data: { workBlockId: bkDocs.id, title: 'Получение заключения пожарного надзора', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(10), assigneeId: emp3.id } })
  const kTask11 = await prisma.task.create({ data: { workBlockId: bkDocs.id, title: 'Оформление технического паспорта БТИ', status: TaskStatus.NOT_STARTED, priority: Priority.HIGH, deadline: daysFromNow(18), assigneeId: emp3.id } })

  // Reviews
  await prisma.taskReview.create({ data: { taskId: kTask1.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Работы выполнены в соответствии с проектом. Замечаний нет.', createdAt: daysAgo(5) } })
  await prisma.taskReview.create({ data: { taskId: kTask5.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Принято. Укладка ровная, швы герметичны.', createdAt: daysAgo(8) } })
  await prisma.taskReview.create({ data: { taskId: kTask8.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Система сигнализации принята, акт подписан.', createdAt: daysAgo(10) } })
  await prisma.taskReview.create({ data: { taskId: kTask6.id, reviewerId: reviewer.id, decision: ReviewDecision.RETURNED, comment: 'Обнаружены сколы плитки в 3-х местах. Требуется замена и перекладка. Срок — 5 рабочих дней.', newDeadline: daysFromNow(5), createdAt: daysAgo(2) } })

  // Comments
  await prisma.taskComment.create({ data: { taskId: kTask2.id, authorId: emp2.id, content: 'Завезли материал, начинаем работы с утра. Планируем закончить за 2 дня.' } })
  await prisma.taskComment.create({ data: { taskId: kTask3.id, authorId: emp2.id, content: 'Подрядчик ссылается на задержку поставки материалов. Ищем замену.' } })
  await prisma.taskComment.create({ data: { taskId: kTask3.id, authorId: manager.id, content: 'Немедленно найти другого подрядчика. Задержка недопустима.', isSystem: false } })
  await prisma.taskComment.create({ data: { taskId: kTask6.id, authorId: emp2.id, content: 'Принял замечания проверяющего. Заказали новую плитку, доставка через 2 дня.' } })
  await prisma.taskComment.create({ data: { taskId: kTask7.id, authorId: emp1.id, content: 'Пусконаладка в процессе. Выявлены проблемы с балансировкой воздухораспределения на 2-м этаже.' } })

  console.log('✅ Объект Киров создан')

  // ─── OBJECT 2: МОСКВА 1 ──────────────────────────────────
  const objMoscow = await prisma.object.create({
    data: { name: 'Москва 1', address: 'Проспект Мира, 115', city: 'Москва', status: ObjectStatus.IN_PROGRESS, deadline: daysFromNow(35), description: 'Офисный центр класса B+. Сдача в 2-х очередях.' }
  })

  const blocks_moscow = await Promise.all([
    prisma.workBlock.create({ data: { objectId: objMoscow.id, name: 'Строительные конструкции', order: 1 } }),
    prisma.workBlock.create({ data: { objectId: objMoscow.id, name: 'Отделка помещений', order: 2 } }),
    prisma.workBlock.create({ data: { objectId: objMoscow.id, name: 'Электрика', order: 3 } }),
    prisma.workBlock.create({ data: { objectId: objMoscow.id, name: 'Сантехника и ВК', order: 4 } }),
    prisma.workBlock.create({ data: { objectId: objMoscow.id, name: 'Слаботочные системы', order: 5 } }),
    prisma.workBlock.create({ data: { objectId: objMoscow.id, name: 'Сдача госкомиссии', order: 6 } }),
  ])

  const [bmConstr, bmOtdelka, bmElec, bmSan, bmSlabo, bmGos] = blocks_moscow

  const mTask1 = await prisma.task.create({ data: { workBlockId: bmConstr.id, title: 'Монтаж межэтажных перекрытий (4-6 этаж)', status: TaskStatus.ACCEPTED, priority: Priority.HIGH, deadline: daysAgo(15), assigneeId: emp2.id, contractor: 'АО «СпецМонтаж»' } })
  const mTask2 = await prisma.task.create({ data: { workBlockId: bmConstr.id, title: 'Установка лестничных маршей', status: TaskStatus.ACCEPTED, priority: Priority.HIGH, deadline: daysAgo(12), assigneeId: emp2.id, contractor: 'АО «СпецМонтаж»' } })
  const mTask3 = await prisma.task.create({ data: { workBlockId: bmOtdelka.id, title: 'Штукатурка стен (1-3 этаж)', status: TaskStatus.RETURNED, priority: Priority.HIGH, deadline: daysFromNow(6), returnedAt: daysAgo(3), returnDeadline: daysFromNow(6), assigneeId: emp1.id, contractor: 'ООО «МастерОтделка»' } })
  const mTask4 = await prisma.task.create({ data: { workBlockId: bmOtdelka.id, title: 'Штукатурка стен (4-6 этаж)', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, deadline: daysFromNow(12), assigneeId: emp1.id, contractor: 'ООО «МастерОтделка»' } })
  const mTask5 = await prisma.task.create({ data: { workBlockId: bmOtdelka.id, title: 'Подвесные потолки (Armstrong) в коридорах', status: TaskStatus.READY_FOR_REVIEW, priority: Priority.MEDIUM, deadline: daysFromNow(4), assigneeId: emp3.id, contractor: 'ООО «ПотолокСтрой»' } })
  const mTask6 = await prisma.task.create({ data: { workBlockId: bmElec.id, title: 'Прокладка кабеля силового (все этажи)', status: TaskStatus.ACCEPTED, priority: Priority.CRITICAL, deadline: daysAgo(7), assigneeId: emp1.id, contractor: 'ООО «ЭлектроМонтаж»' } })
  const mTask7 = await prisma.task.create({ data: { workBlockId: bmElec.id, title: 'Монтаж щитовых и ВРУ', status: TaskStatus.OVERDUE, priority: Priority.CRITICAL, deadline: daysAgo(3), assigneeId: emp1.id, contractor: 'ООО «ЭлектроМонтаж»', overdueSince: daysAgo(3) } })
  const mTask8 = await prisma.task.create({ data: { workBlockId: bmElec.id, title: 'Монтаж освещения (1-3 этаж)', status: TaskStatus.NOT_STARTED, priority: Priority.MEDIUM, deadline: daysFromNow(18), assigneeId: emp3.id, contractor: 'ООО «СветТех»' } })
  const mTask9 = await prisma.task.create({ data: { workBlockId: bmSan.id, title: 'Монтаж систем водоснабжения', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, deadline: daysFromNow(8), assigneeId: emp2.id, contractor: 'ООО «ВодаСервис»' } })
  const mTask10 = await prisma.task.create({ data: { workBlockId: bmSan.id, title: 'Монтаж канализации', status: TaskStatus.ACCEPTED, priority: Priority.HIGH, deadline: daysAgo(9), assigneeId: emp2.id, contractor: 'ООО «ВодаСервис»' } })
  const mTask11 = await prisma.task.create({ data: { workBlockId: bmSlabo.id, title: 'Монтаж СКС (структурированной кабельной сети)', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, deadline: daysFromNow(15), assigneeId: emp3.id, contractor: 'ЗАО «НетворкПро»' } })
  const mTask12 = await prisma.task.create({ data: { workBlockId: bmSlabo.id, title: 'Монтаж видеонаблюдения', status: TaskStatus.NOT_STARTED, priority: Priority.MEDIUM, deadline: daysFromNow(22), assigneeId: emp3.id, contractor: 'ЗАО «НетворкПро»' } })
  const mTask13 = await prisma.task.create({ data: { workBlockId: bmGos.id, title: 'Подготовка исполнительной документации', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(25), assigneeId: emp1.id } })
  const mTask14 = await prisma.task.create({ data: { workBlockId: bmGos.id, title: 'Получение разрешения на ввод в эксплуатацию', status: TaskStatus.NOT_STARTED, priority: Priority.CRITICAL, deadline: daysFromNow(32), assigneeId: emp3.id } })

  await prisma.taskReview.create({ data: { taskId: mTask1.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Перекрытия смонтированы согласно проекту. Акт скрытых работ подписан.', createdAt: daysAgo(15) } })
  await prisma.taskReview.create({ data: { taskId: mTask2.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Принято без замечаний.', createdAt: daysAgo(12) } })
  await prisma.taskReview.create({ data: { taskId: mTask6.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Кабельные трассы проверены, соответствуют проекту.', createdAt: daysAgo(7) } })
  await prisma.taskReview.create({ data: { taskId: mTask10.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Система канализации принята. Опрессовка проведена успешно.', createdAt: daysAgo(9) } })
  await prisma.taskReview.create({ data: { taskId: mTask3.id, reviewerId: reviewer.id, decision: ReviewDecision.RETURNED, comment: 'Неровности стен превышают допуск 5мм/2м на 3-м этаже. Требуется перештукатурить секции А3-А5. Срок — 6 рабочих дней.', newDeadline: daysFromNow(6), createdAt: daysAgo(3) } })

  await prisma.taskComment.create({ data: { taskId: mTask7.id, authorId: manager.id, content: 'КРИТИЧНО. ВРУ должны быть смонтированы до начала пусконаладки. Требую объяснений с подрядчика.' } })
  await prisma.taskComment.create({ data: { taskId: mTask7.id, authorId: emp1.id, content: 'Подрядчик сообщил о задержке оборудования. Ожидаемая поставка — через 2 дня. Прошу зафиксировать.' } })
  await prisma.taskComment.create({ data: { taskId: mTask3.id, authorId: emp1.id, content: 'Принял к устранению. Направил бригаду на исправление отклонений.' } })

  console.log('✅ Объект Москва 1 создан')

  // ─── OBJECT 3: ВЛАДИМИР (ДВОРЯНСКАЯ) ─────────────────────
  const objVladimir = await prisma.object.create({
    data: { name: 'Владимир (Дворянская)', address: 'ул. Дворянская, 12', city: 'Владимир', status: ObjectStatus.IN_PROGRESS, deadline: daysFromNow(14), description: 'Торгово-развлекательный комплекс. Проблемный объект. Требует особого контроля. Задержка фасадных работ 12 дней.' }
  })

  const blocks_vlad = await Promise.all([
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Фасад и облицовка', order: 1 } }),
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Вывески и навигация', order: 2 } }),
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Входная группа', order: 3 } }),
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Внутренняя отделка', order: 4 } }),
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Инженерные системы', order: 5 } }),
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Благоустройство', order: 6 } }),
    prisma.workBlock.create({ data: { objectId: objVladimir.id, name: 'Финальная приёмка', order: 7 } }),
  ])

  const [vFasad, vVyveski, vVhod, vInner, vEng, vBlago, vFinish] = blocks_vlad

  // ФАСАД — много просрочек и возвратов
  const vt1 = await prisma.task.create({ data: { workBlockId: vFasad.id, title: 'Монтаж облицовочных панелей (северный фасад)', status: TaskStatus.OVERDUE, priority: Priority.CRITICAL, deadline: daysAgo(7), assigneeId: emp2.id, contractor: 'ООО «РегионФасад»', overdueSince: daysAgo(7) } })
  const vt2 = await prisma.task.create({ data: { workBlockId: vFasad.id, title: 'Монтаж облицовочных панелей (южный фасад)', status: TaskStatus.RETURNED, priority: Priority.CRITICAL, deadline: daysFromNow(4), returnedAt: daysAgo(1), returnDeadline: daysFromNow(4), assigneeId: emp2.id, contractor: 'ООО «РегионФасад»' } })
  const vt3 = await prisma.task.create({ data: { workBlockId: vFasad.id, title: 'Монтаж облицовочных панелей (западный фасад)', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(5), assigneeId: emp2.id, contractor: 'ООО «РегионФасад»' } })
  const vt4 = await prisma.task.create({ data: { workBlockId: vFasad.id, title: 'Монтаж декоративных элементов фасада', status: TaskStatus.NOT_STARTED, priority: Priority.HIGH, deadline: daysFromNow(9), assigneeId: emp1.id, contractor: 'ООО «АртФасад»' } })
  const vt5 = await prisma.task.create({ data: { workBlockId: vFasad.id, title: 'Герметизация и покраска фасадных стыков', status: TaskStatus.NOT_STARTED, priority: Priority.HIGH, deadline: daysFromNow(11), assigneeId: emp1.id, contractor: 'ООО «РегионФасад»' } })
  const vt6 = await prisma.task.create({ data: { workBlockId: vFasad.id, title: 'Монтаж водосточных систем фасада', status: TaskStatus.OVERDUE, priority: Priority.HIGH, deadline: daysAgo(5), assigneeId: emp2.id, contractor: 'ИП Соловьёв Р.А.', overdueSince: daysAgo(5) } })

  // ВЫВЕСКИ — с возвратами
  const vt7 = await prisma.task.create({ data: { workBlockId: vVyveski.id, title: 'Монтаж главной вывески (буквы объёмные)', status: TaskStatus.RETURNED, priority: Priority.CRITICAL, deadline: daysFromNow(3), returnedAt: daysAgo(2), returnDeadline: daysFromNow(3), assigneeId: emp3.id, contractor: 'ООО «РекламаМаркет»' } })
  const vt8 = await prisma.task.create({ data: { workBlockId: vVyveski.id, title: 'Установка навигационных стел на парковке', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, deadline: daysFromNow(7), assigneeId: emp3.id, contractor: 'ООО «РекламаМаркет»' } })
  const vt9 = await prisma.task.create({ data: { workBlockId: vVyveski.id, title: 'Монтаж подсветки вывески (LED)', status: TaskStatus.NOT_STARTED, priority: Priority.HIGH, deadline: daysFromNow(10), assigneeId: emp3.id, contractor: 'ООО «СветЭффект»' } })
  const vt10 = await prisma.task.create({ data: { workBlockId: vVyveski.id, title: 'Брендирование парковочных зон', status: TaskStatus.OVERDUE, priority: Priority.MEDIUM, deadline: daysAgo(3), assigneeId: emp3.id, contractor: 'ООО «РекламаМаркет»', overdueSince: daysAgo(3) } })

  // ВХОДНАЯ ГРУППА — критические задачи
  const vt11 = await prisma.task.create({ data: { workBlockId: vVhod.id, title: 'Монтаж автоматических дверей (главный вход)', status: TaskStatus.READY_FOR_REVIEW, priority: Priority.CRITICAL, deadline: daysFromNow(2), assigneeId: emp1.id, contractor: 'ООО «АвтоДвери»' } })
  const vt12 = await prisma.task.create({ data: { workBlockId: vVhod.id, title: 'Монтаж систем контроля доступа', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(6), assigneeId: emp1.id, contractor: 'ЗАО «СекьюритиСистемс»' } })
  const vt13 = await prisma.task.create({ data: { workBlockId: vVhod.id, title: 'Укладка плитки на входных площадках', status: TaskStatus.RETURNED, priority: Priority.HIGH, deadline: daysFromNow(4), returnedAt: daysAgo(1), returnDeadline: daysFromNow(4), assigneeId: emp2.id, contractor: 'ООО «ОтделкаПро»' } })
  const vt14 = await prisma.task.create({ data: { workBlockId: vVhod.id, title: 'Монтаж козырька над главным входом', status: TaskStatus.OVERDUE, priority: Priority.CRITICAL, deadline: daysAgo(6), assigneeId: emp2.id, contractor: 'АО «МеталлоКонструкция»', overdueSince: daysAgo(6) } })

  // ВНУТРЕННЯЯ ОТДЕЛКА
  const vt15 = await prisma.task.create({ data: { workBlockId: vInner.id, title: 'Финишная отделка общественных зон (атриум)', status: TaskStatus.IN_PROGRESS, priority: Priority.HIGH, deadline: daysFromNow(8), assigneeId: emp1.id, contractor: 'ООО «ПремиумОтделка»' } })
  const vt16 = await prisma.task.create({ data: { workBlockId: vInner.id, title: 'Монтаж подвесных потолков в ТЗ', status: TaskStatus.ACCEPTED, priority: Priority.MEDIUM, deadline: daysAgo(6), assigneeId: emp1.id, contractor: 'ООО «ПотолокСтрой»' } })
  const vt17 = await prisma.task.create({ data: { workBlockId: vInner.id, title: 'Монтаж перегородок в арендных зонах', status: TaskStatus.ACCEPTED, priority: Priority.MEDIUM, deadline: daysAgo(10), assigneeId: emp2.id, contractor: 'ООО «ПремиумОтделка»' } })

  // ИНЖЕНЕРНЫЕ СИСТЕМЫ
  const vt18 = await prisma.task.create({ data: { workBlockId: vEng.id, title: 'Пусконаладка системы кондиционирования', status: TaskStatus.OVERDUE, priority: Priority.CRITICAL, deadline: daysAgo(2), assigneeId: emp1.id, contractor: 'ООО «КлиматТех»', overdueSince: daysAgo(2) } })
  const vt19 = await prisma.task.create({ data: { workBlockId: vEng.id, title: 'Финальные испытания электросети', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(5), assigneeId: emp1.id, contractor: 'ООО «ЭлектроМонтаж»' } })

  // БЛАГОУСТРОЙСТВО
  const vt20 = await prisma.task.create({ data: { workBlockId: vBlago.id, title: 'Асфальтирование въезда и парковки', status: TaskStatus.NOT_STARTED, priority: Priority.HIGH, deadline: daysFromNow(12), assigneeId: emp3.id, contractor: 'ОАО «ДорСтрой»' } })
  const vt21 = await prisma.task.create({ data: { workBlockId: vBlago.id, title: 'Озеленение территории (посадка деревьев)', status: TaskStatus.NOT_STARTED, priority: Priority.LOW, deadline: daysFromNow(13), assigneeId: emp3.id, contractor: 'ООО «ГринЛенд»' } })

  // ФИНАЛЬНАЯ ПРИЁМКА
  const vt22 = await prisma.task.create({ data: { workBlockId: vFinish.id, title: 'Подготовка пакета исполнительной документации', status: TaskStatus.IN_PROGRESS, priority: Priority.CRITICAL, deadline: daysFromNow(10), assigneeId: emp3.id } })
  const vt23 = await prisma.task.create({ data: { workBlockId: vFinish.id, title: 'Приёмка Роспотребнадзором', status: TaskStatus.NOT_STARTED, priority: Priority.CRITICAL, deadline: daysFromNow(13), assigneeId: emp3.id } })

  // Reviews for Vladimir
  await prisma.taskReview.create({ data: { taskId: vt16.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Потолки приняты. Уровень выдержан, плитки закреплены надёжно.', createdAt: daysAgo(6) } })
  await prisma.taskReview.create({ data: { taskId: vt17.id, reviewerId: reviewer.id, decision: ReviewDecision.ACCEPTED, comment: 'Перегородки приняты согласно проекту планировки.', createdAt: daysAgo(10) } })
  await prisma.taskReview.create({ data: { taskId: vt2.id, reviewerId: reviewer.id, decision: ReviewDecision.RETURNED, comment: 'Панели смонтированы неравномерно. Зазоры 12-18мм вместо допустимых 8мм. Требуется полный перемонтаж секций С3-С7. Новый срок — 4 рабочих дня.', newDeadline: daysFromNow(4), createdAt: daysAgo(1) } })
  await prisma.taskReview.create({ data: { taskId: vt7.id, reviewerId: reviewer.id, decision: ReviewDecision.RETURNED, comment: 'Буквы установлены криво. Отклонение от горизонтали 3 градуса. Подсветка не работает на "Д" и "Р". Требуется полный перемонтаж.', newDeadline: daysFromNow(3), createdAt: daysAgo(2) } })
  await prisma.taskReview.create({ data: { taskId: vt13.id, reviewerId: reviewer.id, decision: ReviewDecision.RETURNED, comment: 'Плитка уложена без соблюдения симметрии рисунка. Видны сколы на 2-х плитах. Переделать по всей площади входной группы.', newDeadline: daysFromNow(4), createdAt: daysAgo(1) } })

  // Comments for Vladimir (dramatic context)
  await prisma.taskComment.create({ data: { taskId: vt1.id, authorId: manager.id, content: '⚠️ КРИТИЧНО. 7 дней просрочки. Подрядчик ООО «РегионФасад» не выходит на связь. Направляем официальное уведомление.' } })
  await prisma.taskComment.create({ data: { taskId: vt1.id, authorId: emp2.id, content: 'Подрядчик объяснил задержку сломанным краном. Аренда нового крана оформлена, выход на объект завтра в 7:00.' } })
  await prisma.taskComment.create({ data: { taskId: vt14.id, authorId: manager.id, content: '⛔ СТОП. Без козырька не может быть принята входная группа. Это блокирует всю цепочку. АО «МеталлоКонструкция» — дать объяснения.' } })
  await prisma.taskComment.create({ data: { taskId: vt14.id, authorId: emp2.id, content: 'Металлоконструкция сообщила: задержка поставки фермы из-за заводского брака. Переделывают. Прибытие через 3 дня.' } })
  await prisma.taskComment.create({ data: { taskId: vt18.id, authorId: emp1.id, content: 'Инженер КлиматТех не был допущен на объект из-за отсутствия пропуска. Пропуска оформляются.' } })
  await prisma.taskComment.create({ data: { taskId: vt18.id, authorId: manager.id, content: 'Это НЕПРИЕМЛЕМО. Пропуска должны быть оформлены ДО начала работ. Устраняйте немедленно.' } })
  await prisma.taskComment.create({ data: { taskId: vt7.id, authorId: emp3.id, content: 'Приняли замечания. Рекламное агентство направляет монтажников для переустановки. Также меняется кабель подсветки.' } })

  // Weekly Reports
  await prisma.weeklyReport.create({
    data: {
      objectId: objVladimir.id, authorId: emp3.id,
      weekStart: daysAgo(7), weekEnd: daysAgo(1),
      content: 'За прошедшую неделю выполнены работы: приняты потолки и перегородки. Завершена укладка плитки атриума (1 этаж). Монтаж фасадных панелей — 60% южного фасада. Критические задержки по северному фасаду и козырьку входной группы.',
      issues: 'Подрядчик ООО «РегионФасад» систематически срывает сроки. Рекомендую применить штрафные санкции согласно договору. Задержка поставки козырька блокирует сдачу входной группы.',
      nextSteps: 'Контроль выхода подрядчика РегионФасад ежедневно. Ускорить оформление пропусков для КлиматТех. Финализировать пакет документации к 10-му числу.'
    }
  })

  await prisma.weeklyReport.create({
    data: {
      objectId: objKirov.id, authorId: emp1.id,
      weekStart: daysAgo(7), weekEnd: daysAgo(1),
      content: 'Приняты фасадные работы и напольное покрытие 1-го этажа. Начата пусконаладка вентиляции. Выдано замечание по 2-му этажу (плитка) — подрядчик устраняет.',
      issues: 'Просрочка по водосточной системе. ИП Жуков не приступил к работам. Рассматриваем замену подрядчика.',
      nextSteps: 'Завершить пусконаладку вентиляции. Проверить устранение замечаний по плитке. Найти альтернативного подрядчика по водосточке.'
    }
  })

  console.log('✅ Объект Владимир (Дворянская) создан')
  console.log('')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('🎉 Seed завершён успешно!')
  console.log('')
  console.log('👤 Пользователи для входа:')
  console.log('   admin@shtab.ru       / admin123    (Администратор)')
  console.log('   ivanov@shtab.ru      / manager123  (Руководитель)')
  console.log('   petrov@shtab.ru      / reviewer123 (Проверяющий)')
  console.log('   sidorov@shtab.ru     / emp123      (Сотрудник)')
  console.log('   kozlov@shtab.ru      / emp123      (Сотрудник)')
  console.log('   morozova@shtab.ru    / emp123      (Сотрудник)')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .catch((e) => { console.error('❌ Ошибка seed:', e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
